// Listening to a document from the viewer. The voice is a stand-in, so a run makes no sound: the test ends each piece.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { devices, webkit, type Locator, type Page } from '@playwright/test'
import { expect, skipNews, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

/** Two pages, with a sentence over two lines on the first. */
async function book(): Promise<Buffer> {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const pages = [
    ['Il faro si accende la sera. Una lente', 'raccoglie la luce della lampada. Poi gira.'],
    ['Il mare è scuro. I marinai guardano la costa.']
  ]
  for (const lines of pages) {
    const page = pdf.addPage([420, 595])
    lines.forEach((line, index) => page.drawText(line, { x: 40, y: 500 - index * 24, size: 14, font }))
  }
  return Buffer.from(await pdf.save())
}

/** Puts a silent voice in the page. `said` is what it was asked, `endPiece` finishes the piece being said. */
const silentVoice = () => {
  const said: { text: string; rate: number }[] = []
  let now: SpeechSynthesisUtterance | null = null
  const voice = {
    get speaking() {
      return now !== null
    },
    pending: false,
    paused: false,
    getVoices: () => [],
    speak: (utterance: SpeechSynthesisUtterance) => {
      said.push({ text: utterance.text, rate: Number(utterance.rate.toFixed(1)) })
      now = utterance
    },
    cancel: () => (now = null),
    pause: () => {},
    resume: () => {}
  }
  Object.defineProperty(window, 'speechSynthesis', { value: voice, configurable: true })
  // The WebKit of the tests has no voices on Windows, not even the words to ask for one; an iPhone does.
  if (!('SpeechSynthesisUtterance' in window))
    Object.assign(window, {
      SpeechSynthesisUtterance: class {
        rate = 1
        text: string
        constructor(text: string) {
          this.text = text
        }
      }
    })
  Object.assign(window, {
    said,
    endPiece: () => {
      const ended = now
      now = null
      ended?.onend?.(new Event('end') as SpeechSynthesisEvent)
    }
  })
}
type Voice = { said: { text: string; rate: number }[]; endPiece: () => void }
const lastSaid = (page: Page) => page.evaluate(() => (window as unknown as Voice).said.at(-1))
const endPiece = (page: Page) => page.evaluate(() => (window as unknown as Voice).endPiece())
/** The words lit on the page. */
const lit = (page: Page) =>
  page.evaluate(() =>
    [...(CSS.highlights.get('document-spoken') ?? [])].map((range) => (range as Range).toString().replace(/\s+/g, ' '))
  )

/** Sends the PDF with a question and opens it. */
async function openBook(page: Page, file: string): Promise<Locator> {
  await expect(page.locator('#messaggio')).toBeEnabled()
  await page.getByRole('button', { name: 'Allega' }).click()
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles(file)
  await expect(page.getByText('storia.pdf').first()).toBeVisible()
  await page.locator('#messaggio').fill('Guarda questo')
  await page.getByRole('button', { name: 'Invia' }).click()
  await expect(page.getByText(FAKE_REPLY).last()).toBeVisible()
  await page.getByRole('button', { name: 'storia.pdf', exact: true }).last().click()
  return page.getByRole('dialog', { name: 'storia.pdf' })
}

test('a PDF is listened to, the sentence is lit, and it starts again from there', async ({ fioca }) => {
  const { window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-listen-'))
  try {
    const file = join(folder, 'storia.pdf')
    writeFileSync(file, await book())
    await window.addInitScript(silentVoice)
    await window.reload()
    const viewer = await openBook(window, file)
    await viewer.getByRole('button', { name: 'Ascolta', exact: true }).click()
    await expect(viewer.getByText('Pagina 1 di 2 · circa un minuto')).toBeVisible()
    await expect.poll(() => lit(window)).toEqual(['Il faro si accende la sera.'])
    await endPiece(window)
    // Over the end of a line: the two pieces of the page have no space between them.
    await expect.poll(() => lit(window)).toEqual(['Una lenteraccoglie la luce della lampada.'])
    expect((await lastSaid(window))?.text).toBe('Una lente raccoglie la luce della lampada.')
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/listen.png` })

    // Another speed says the same sentence again; the voice turns the page.
    await viewer.getByRole('button', { name: 'Velocità: 1×' }).click()
    await expect.poll(() => lastSaid(window)).toEqual({ text: 'Una lente raccoglie la luce della lampada.', rate: 1.2 })
    await viewer.getByRole('button', { name: 'Frase dopo' }).click()
    await viewer.getByRole('button', { name: 'Frase dopo' }).click()
    await expect(viewer.getByText('2 di 2', { exact: true })).toBeVisible()
    await expect.poll(() => lit(window)).toEqual(['Il mare è scuro.'])

    // A page turned by hand does not lose the place, and closing does not either.
    await viewer.getByRole('button', { name: 'Pagina precedente' }).click()
    await expect(viewer.getByText('1 di 2', { exact: true })).toBeVisible()
    await expect(viewer.getByText(/^Pagina 2 di 2/)).toBeVisible()
    await window.keyboard.press('Escape')
    await expect(viewer).toHaveCount(0)
    await window.reload()
    await window.getByRole('button', { name: 'storia.pdf', exact: true }).last().click()
    await viewer.getByRole('button', { name: 'Riprendi l’ascolto' }).click()
    await expect.poll(async () => (await lastSaid(window))?.text).toBe('Il mare è scuro.')
    await expect(viewer.getByText('2 di 2', { exact: true })).toBeVisible()
    await viewer.getByRole('button', { name: 'Pausa' }).click()
    await expect(viewer.getByRole('button', { name: 'Ascolta', exact: true })).toBeVisible()
    // Turned away while still, the page comes back with the voice.
    await viewer.getByRole('button', { name: 'Pagina precedente' }).click()
    await expect(viewer.getByText('1 di 2', { exact: true })).toBeVisible()
    await viewer.getByRole('button', { name: 'Ascolta', exact: true }).click()
    await expect(viewer.getByText('2 di 2', { exact: true })).toBeVisible()
    await viewer.getByRole('button', { name: 'Pausa' }).click()

    // Heard to the end, it begins again from the start.
    await viewer.getByRole('button', { name: 'Ascolta', exact: true }).click()
    await endPiece(window)
    await expect.poll(async () => (await lastSaid(window))?.text).toBe('I marinai guardano la costa.')
    await endPiece(window)
    await expect(viewer.getByRole('button', { name: 'Ascolta', exact: true })).toBeVisible()
    await expect(viewer.getByText(/^Pagina 1 di 2/)).toBeVisible()
    // Over, there is nothing to resume.
    await viewer.getByRole('button', { name: 'Chiudi l’ascolto' }).click()
    await expect(viewer.getByRole('button', { name: 'Ascolta', exact: true })).toBeVisible()

    // A voice on the internet never gets the document.
    await window.evaluate(() =>
      Object.assign(speechSynthesis, { getVoices: () => [{ lang: 'it-IT', localService: false }] })
    )
    const before = await window.evaluate(() => (window as unknown as Voice).said.length)
    await viewer.getByRole('button', { name: 'Ascolta', exact: true }).click()
    await expect(viewer.getByText('Qui non trovo una voce che possa leggere.')).toBeVisible()
    expect(await window.evaluate(() => (window as unknown as Voice).said.length)).toBe(before)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

test('on the phone it is listened to from the words selected', async ({ fioca }) => {
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-listen-'))
  const browser = await webkit.launch()
  try {
    const file = join(folder, 'storia.pdf')
    writeFileSync(file, await book())
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.addInitScript(silentVoice)
    await phone.goto(fioca.address)
    const viewer = await openBook(phone, file)
    const words = viewer.locator('.pdf-words span', { hasText: 'raccoglie' })
    await expect(words).toBeVisible()
    await words.evaluate((element) => document.getSelection()!.selectAllChildren(element))
    await viewer.getByRole('button', { name: 'Ascolta da qui' }).tap()
    await expect.poll(async () => (await lastSaid(phone))?.text).toBe('Una lente raccoglie la luce della lampada.')
    await expect(viewer.getByRole('group', { name: 'Ascolto del documento' })).toBeVisible()
    await expect.poll(() => lit(phone)).toEqual(['Una lenteraccoglie la luce della lampada.'])
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/listen-phone.png` })
  } finally {
    await browser.close()
    rmSync(folder, { recursive: true, force: true })
  }
})

test('a browser without a voice says so, instead of seeming to read', async ({ fioca }) => {
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-listen-'))
  const browser = await webkit.launch()
  try {
    const file = join(folder, 'storia.pdf')
    writeFileSync(file, await book())
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.addInitScript(silentVoice)
    await phone.addInitScript(() => {
      Object.assign(window, { SpeechSynthesisUtterance: undefined })
      Reflect.deleteProperty(Intl, 'Segmenter')
    })
    await phone.goto(fioca.address)
    const viewer = await openBook(phone, file)
    await viewer.getByRole('button', { name: 'Ascolta', exact: true }).tap()
    await expect(viewer.getByText('Qui non trovo una voce che possa leggere.')).toBeVisible()
    await expect(viewer.getByRole('button', { name: 'Pausa' })).toHaveCount(0)
  } finally {
    await browser.close()
    rmSync(folder, { recursive: true, force: true })
  }
})
