// Marking a PDF in the viewer: colours, a note, and the copy, on the computer and on a phone.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { degrees, PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { devices, webkit, type Locator, type Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { expect, skipNews, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

/** Two pages: a sentence on two lines, and the same on a page turned on its side. */
async function contract(): Promise<Buffer> {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const lines = ['Il recesso va dato con sei mesi', 'di preavviso, per iscritto.']
  const plain = pdf.addPage([420, 595])
  lines.forEach((line, index) => plain.drawText(line, { x: 40, y: 500 - index * 24, size: 16, font }))
  // Read upright once the page is turned: written upwards in the file.
  const turned = pdf.addPage([420, 595])
  turned.setRotation(degrees(90))
  lines.forEach((line, index) =>
    turned.drawText(line, { x: 60 + index * 24, y: 60, size: 16, font, rotate: degrees(90) })
  )
  return Buffer.from(await pdf.save())
}

/** Drags from the start of the first line to the end of the second. */
async function dragSentence(page: Page, viewer: Locator) {
  const first = viewer.locator('.pdf-words span', { hasText: 'Il recesso' })
  const last = viewer.locator('.pdf-words span', { hasText: 'di preavviso' })
  await expect(last).toBeVisible()
  const [from, to] = [(await first.boundingBox())!, (await last.boundingBox())!]
  await page.mouse.move(from.x + 1, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width - 1, to.y + to.height / 2, { steps: 10 })
  await page.mouse.up()
}

/** What pdf.js reads in the copy: kind, note, and the lines of each highlight. */
async function annotations(path: string) {
  const pdf = await getDocument({ data: new Uint8Array(readFileSync(path)), verbosity: 0 }).promise
  const pages = []
  for (let number = 1; number <= pdf.numPages; number += 1) {
    const page = await pdf.getPage(number)
    const words = (await page.getTextContent()).items.filter((item) => 'str' in item && item.str.trim())
    pages.push({
      marks: (await page.getAnnotations()).map((item) => ({
        kind: item.subtype,
        note: item.contentsObj?.str ?? '',
        rect: item.rect as number[],
        lines: (item.quadPoints?.length ?? 0) / 8
      })),
      // Where each line starts in the file.
      starts: words.map((item) => ('transform' in item ? [item.transform[4], item.transform[5]] : [0, 0]))
    })
  }
  return pages
}

test('a sentence is marked with a note, and the copy has it where it was put', async ({ fioca }) => {
  const { app, window, address } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-marks-'))
  try {
    const file = join(folder, 'contratto.pdf')
    const target = join(folder, 'copia.pdf')
    writeFileSync(file, await contract())
    const before = readFileSync(file)
    await expect(window.locator('#messaggio')).toBeEnabled()
    await window.getByRole('button', { name: 'Allega' }).click()
    const chooser = window.waitForEvent('filechooser')
    await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
    await (await chooser).setFiles(file)
    await expect(window.getByText('contratto.pdf')).toBeVisible()
    await window.locator('#messaggio').fill('Guarda questo')
    await window.getByRole('button', { name: 'Invia' }).click()
    await expect(window.getByText(FAKE_REPLY)).toBeVisible()

    await window.getByRole('button', { name: 'contratto.pdf', exact: true }).click()
    const viewer = window.getByRole('dialog', { name: 'contratto.pdf' })
    await expect(viewer.getByRole('button', { name: 'Salva una copia' })).toHaveCount(0)
    await dragSentence(window, viewer)
    // The end of a line is a space, also for the question.
    await expect(viewer.getByText('«Il recesso va dato con sei mesi di preavviso, per iscritto.» · p. 1')).toBeVisible()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/marks-choose.png` })
    await viewer.getByRole('button', { name: 'Nota', exact: true }).click()
    await viewer.getByRole('textbox', { name: 'Scrivi la nota…' }).fill('Chiedere se è trattabile')
    await viewer.getByRole('button', { name: 'Fatto' }).click()
    await expect(viewer.getByText('1 segno · 1 nota · da salvare in una copia')).toBeVisible()

    // The page on its side.
    await viewer.getByRole('button', { name: 'Pagina successiva' }).click()
    await dragSentence(window, viewer)
    await viewer.getByRole('button', { name: 'Evidenzia in verde' }).click()
    await expect(viewer.getByText('2 segni · 1 nota · da salvare in una copia')).toBeVisible()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/marks-turned.png` })

    // Closed by mistake, the marks are still there; a click on the words opens the note.
    await window.keyboard.press('Escape')
    await window.getByRole('button', { name: 'contratto.pdf', exact: true }).click()
    await viewer.locator('.pdf-words span', { hasText: 'Il recesso' }).click()
    await expect(viewer.getByRole('textbox', { name: 'Scrivi la nota…' })).toHaveValue('Chiedere se è trattabile')
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/marks-note.png` })
    await viewer.getByRole('button', { name: 'Fatto' }).click()

    // The original cannot be chosen; another name is written.
    const saveTo = (path: string) =>
      app.evaluate(({ dialog }, filePath) => {
        dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
      }, path)
    await saveTo(file)
    await viewer.getByRole('button', { name: 'Salva una copia' }).click()
    await expect(viewer.getByText(/il PDF originale non si sovrascrive/)).toBeVisible()
    await saveTo(target)
    await viewer.getByRole('button', { name: 'Salva una copia' }).click()
    await expect(viewer.getByText(/Copia salvata: copia\.pdf/)).toBeVisible()
    expect(readFileSync(file).equals(before)).toBe(true)

    const [plain, turned] = await annotations(target)
    expect(plain.marks.map((mark) => [mark.kind, mark.note, mark.lines])).toEqual([
      ['Highlight', '', 2],
      ['Text', 'Chiedere se è trattabile', 0]
    ])
    expect(turned.marks.map((mark) => [mark.kind, mark.lines])).toEqual([['Highlight', 2]])
    // Both lines of both pages start inside their mark, or on its edge.
    for (const { marks, starts } of [plain, turned])
      for (const [x, y] of starts) {
        const [left, bottom, right, top] = marks[0].rect
        expect(x).toBeGreaterThan(left - 3)
        expect(x).toBeLessThan(right + 3)
        expect(y).toBeGreaterThan(bottom - 3)
        expect(y).toBeLessThan(top + 3)
      }
    if (process.env.SHOT) writeFileSync(`${process.env.SHOT}/copia.pdf`, readFileSync(target))
    await window.keyboard.press('Escape')

    // A mark changed while the dialog was open is not in the copy: it is still to be saved.
    await window.getByRole('button', { name: 'contratto.pdf', exact: true }).click()
    await app.evaluate(({ dialog }) => {
      const waiting = new Promise<string>((resolve) => Object.assign(globalThis, { answerDialog: resolve }))
      dialog.showSaveDialog = (async () => ({
        canceled: false,
        filePath: await waiting
      })) as typeof dialog.showSaveDialog
    })
    await viewer.getByRole('button', { name: 'Salva una copia' }).click()
    await expect(viewer.getByRole('button', { name: 'Salvo…' })).toBeVisible()
    await viewer.locator('.pdf-words span', { hasText: 'Il recesso' }).click()
    await viewer.getByRole('textbox', { name: 'Scrivi la nota…' }).fill('Cambiata dopo')
    await viewer.getByRole('button', { name: 'Fatto' }).click()
    await app.evaluate(
      (_electron, path) => (globalThis as unknown as { answerDialog: (path: string) => void }).answerDialog(path),
      join(folder, 'altra.pdf')
    )
    await expect.poll(() => existsSync(join(folder, 'altra.pdf'))).toBe(true)
    await expect(viewer.getByText('2 segni · 1 nota · da salvare in una copia')).toBeVisible()
    await window.keyboard.press('Escape')

    // On a phone, the PDF just picked shows its pages: it is marked, and the copy is downloaded.
    const browser = await webkit.launch()
    try {
      const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
      await skipNews(phone)
      await phone.goto(address)
      await phone.getByRole('button', { name: 'Allega' }).tap()
      const picker = phone.waitForEvent('filechooser')
      await phone.getByRole('menuitem', { name: 'Documento' }).tap()
      const second = join(folder, 'dal-telefono.pdf')
      writeFileSync(second, await contract())
      await (await picker).setFiles(second)
      await phone.locator('#messaggio').fill('E questo?')
      await phone.getByRole('button', { name: 'Invia' }).tap()
      await phone.getByRole('button', { name: 'dal-telefono.pdf', exact: true }).tap()
      const there = phone.getByRole('dialog', { name: 'dal-telefono.pdf' })
      const words = there.locator('.pdf-words span', { hasText: 'Il recesso' })
      await expect(words).toBeVisible()
      await words.evaluate((element) => document.getSelection()!.selectAllChildren(element))
      await there.getByRole('button', { name: 'Evidenzia in rosa' }).tap()
      await expect(there.getByText('1 segno · da salvare in una copia')).toBeVisible()
      // The page on its side fills the width: the bars under it move it without changing its size, and words and marks
      // must move with it.
      await there.getByRole('button', { name: 'Pagina successiva' }).tap()
      const sideways = there.locator('.pdf-words span', { hasText: 'Il recesso' })
      await expect(sideways).toBeVisible()
      await sideways.evaluate((element) => document.getSelection()!.selectAllChildren(element))
      await expect(there.getByRole('textbox', { name: 'Chiedi su questo…' })).toBeVisible()
      const offset = () =>
        there.evaluate((viewer) => {
          const [page, words] = ['canvas', '.pdf-words'].map((part) =>
            viewer.querySelector(part)!.getBoundingClientRect()
          )
          return Math.abs(page.top - words.top) + Math.abs(page.left - words.left)
        })
      await expect.poll(offset).toBeLessThan(1)
      await there.getByRole('button', { name: 'Togli la frase' }).tap()
      await expect.poll(offset).toBeLessThan(1)
      if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/marks-phone.png` })
      const download = phone.waitForEvent('download')
      await there.getByRole('button', { name: 'Salva una copia' }).tap()
      const got = join(folder, 'scaricata.pdf')
      const down = await download
      expect(down.suggestedFilename()).toBe('dal-telefono-segnato.pdf')
      await down.saveAs(got)
      expect(existsSync(got)).toBe(true)
      expect((await annotations(got))[0].marks.map((mark) => mark.kind)).toEqual(['Highlight'])
    } finally {
      await browser.close()
    }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

test('a PDF locked against changes says it cannot be marked, before any work is done on it', async ({ fioca }) => {
  const { window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-marks-'))
  try {
    // Only the owner's password: it opens for everybody.
    const pdf = await PDFDocument.load(await contract())
    pdf.encrypt({ ownerPassword: 'segreta', userPassword: '', permissions: { modifying: false } })
    const file = join(folder, 'banca.pdf')
    writeFileSync(file, await pdf.save())
    await expect(window.locator('#messaggio')).toBeEnabled()
    await window.getByRole('button', { name: 'Allega' }).click()
    const chooser = window.waitForEvent('filechooser')
    await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
    await (await chooser).setFiles(file)
    await expect(window.getByText('banca.pdf')).toBeVisible()
    await window.locator('#messaggio').fill('Guarda questo')
    await window.getByRole('button', { name: 'Invia' }).click()
    await expect(window.getByText(FAKE_REPLY)).toBeVisible()
    await window.getByRole('button', { name: 'banca.pdf', exact: true }).click()
    const viewer = window.getByRole('dialog', { name: 'banca.pdf' })
    await expect(viewer.getByText('Il PDF è protetto: si può leggere, ma non segnare.')).toBeVisible()
    await dragSentence(window, viewer)
    await expect(viewer.getByRole('textbox', { name: 'Chiedi su questo…' })).toBeVisible()
    await expect(viewer.getByRole('button', { name: 'Evidenzia in giallo' })).toHaveCount(0)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
