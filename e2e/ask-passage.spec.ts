// A sentence selected in a PDF or a book, asked about from the viewer, on both screens.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { devices, webkit, type Locator, type Page } from '@playwright/test'
import { expect, skipNews, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

const SENTENCE = 'Il recesso va dato con sei mesi di preavviso.'

/** Two pages: the sentence is on the second, and a third one is only a drawing. */
async function contract(): Promise<Buffer> {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  pdf.addPage([420, 595]).drawText('Contratto di prova.', { x: 40, y: 500, size: 18, font })
  pdf.addPage([420, 595]).drawText(SENTENCE, { x: 40, y: 500, size: 16, font })
  pdf.addPage([420, 595]).drawRectangle({ x: 40, y: 300, width: 100, height: 100 })
  return Buffer.from(await pdf.save())
}

/** Selects all the words of an element, as a drag or a long press would. */
const select = (part: Locator) =>
  part.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    const selection = window.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
  })

/** Opens the viewer of the attachment sent. */
async function open(page: Page) {
  await page.getByRole('button', { name: 'contratto.pdf', exact: true }).click()
  return page.getByRole('dialog', { name: 'contratto.pdf' })
}

test('a sentence of a PDF is asked about from the viewer, with its page', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'lume-e2e-ask-'))
  try {
    const file = join(folder, 'contratto.pdf')
    writeFileSync(file, await contract())
    await expect(window.locator('#messaggio')).toBeEnabled()
    await window.getByRole('button', { name: 'Allega' }).click()
    const chooser = window.waitForEvent('filechooser')
    await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
    await (await chooser).setFiles(file)
    await expect(window.getByText('contratto.pdf')).toBeVisible()
    await window.locator('#messaggio').fill('Guarda questo')
    await window.getByRole('button', { name: 'Invia' }).click()
    await expect(window.getByText(FAKE_REPLY)).toBeVisible()

    const viewer = await open(window)
    await viewer.getByRole('button', { name: 'Pagina successiva' }).click()
    // A real drag over the words, from the first to the last letter.
    const words = viewer.locator('.pdf-words span', { hasText: 'preavviso' })
    await expect(words).toBeVisible()
    const box = (await words.boundingBox())!
    await window.mouse.move(box.x + 1, box.y + box.height / 2)
    await window.mouse.down()
    await window.mouse.move(box.x + box.width - 1, box.y + box.height / 2, { steps: 8 })
    await window.mouse.up()
    const field = viewer.getByRole('textbox', { name: 'Chiedi su questo…' })
    await field.fill('Quanto preavviso?')
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/ask-passage.png` })
    ollama.replies.push('Sei mesi [pagina 2].')
    await field.press('Enter')
    await expect(viewer).toHaveCount(0)
    await expect(window.getByRole('button', { name: 'Apri il documento a pagina 2' })).toBeVisible()
    expect(ollama.questions.at(-1)).toContain('Quanto preavviso?')
    expect(ollama.questions.at(-1)).toContain('sei mesi di preavviso')
    expect(ollama.questions.at(-1)).toContain('(contratto.pdf, p. 2)')

    // A page that is only a picture says why there is nothing to select.
    const again = await open(window)
    await again.getByRole('button', { name: 'Pagina successiva' }).click()
    await again.getByRole('button', { name: 'Pagina successiva' }).click()
    await expect(again.getByText('Questa pagina è un’immagine: non c’è testo da selezionare.')).toBeVisible()
    await window.keyboard.press('Escape')

    // On the phone the document is its text: the same bar, with the page of the sentence.
    const browser = await webkit.launch()
    try {
      const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
      await skipNews(phone)
      await phone.goto(address)
      const there = await open(phone)
      await select(there.getByText(SENTENCE, { exact: true }))
      const ask = there.getByRole('textbox', { name: 'Chiedi su questo…' })
      await expect(ask).toBeVisible()
      await expect(there.getByText(`«${SENTENCE}» · p. 2`)).toBeVisible()
      if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/ask-passage-phone.png` })
      ollama.replies.push('Significa avvisare sei mesi prima.')
      await there.getByRole('button', { name: 'Chiedi', exact: true }).tap()
      await expect(phone.getByText('Significa avvisare sei mesi prima.')).toBeVisible()
      expect(ollama.questions.at(-1)).toContain(SENTENCE)
    } finally {
      await browser.close()
    }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
