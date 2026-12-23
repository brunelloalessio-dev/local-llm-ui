// A whole document translated from the window: stopped, taken up again, checked, and saved beside the original.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import type { ElectronApplication, Page } from '@playwright/test'
import { docxText } from '../src/shared/office/docx'
import { openZip } from '../src/shared/office/zip'
import { makeZip } from '../test/officeFiles'
import { expect, test } from './app'

const paragraph = (text: string, style = '') =>
  `<w:p>${style && `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>`}<w:r><w:t>${text}</w:t></w:r></w:p>`
const cell = (text: string) => `<w:tc>${paragraph(text)}</w:tc>`

/** A made-up contract: a title, eighty clauses, a table and a picture. */
const contract = () =>
  makeZip({
    'word/document.xml':
      '<w:document xmlns:w="w"><w:body>' +
      paragraph('Contratto di locazione', 'Titolo1') +
      Array.from({ length: 80 }, (_, n) =>
        paragraph(`Articolo ${n + 1}: la rata numero ${n + 1} si paga entro il mese.`)
      ).join('') +
      paragraph('Il canone mensile è di 750,00 euro.') +
      `<w:tbl><w:tr>${cell('Voce')}${cell('Importo')}</w:tr><w:tr>${cell('Cauzione')}${cell('1.500,00')}</w:tr></w:tbl>` +
      '</w:body></w:document>',
    'word/media/image1.png': 'figura'
  })

/** Puts answers in place of the dialogs of the system. */
const dialogs = (app: ElectronApplication, open: string, save: string) =>
  app.evaluate(
    ({ dialog }, [from, to]) => {
      dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [from] })) as typeof dialog.showOpenDialog
      dialog.showSaveDialog = (async () => ({ canceled: false, filePath: to })) as typeof dialog.showSaveDialog
    },
    [open, save]
  )

/** Opens the sheet from the plus button. */
async function openSheet(window: Page) {
  await window.getByRole('button', { name: 'Allega' }).click()
  await window.getByRole('menuitem', { name: 'Traduci un documento…' }).click()
  return window.getByRole('dialog', { name: 'Traduci un documento' })
}

test('a Word file is translated in pieces, stopped, taken up again and saved', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'lume-e2e-translate-'))
  const [original, made] = [join(folder, 'contratto.docx'), join(folder, 'contract.docx')]
  writeFileSync(original, contract())
  try {
    await expect(window.locator('#messaggio')).toBeEnabled()
    await dialogs(app, original, original)
    const sheet = await openSheet(window)
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/translate-pick.png` })
    await sheet.getByRole('button', { name: 'Scegli il file…' }).click()
    await expect(sheet.getByText('85 paragrafi da tradurre.')).toBeVisible()
    await sheet.getByRole('button', { name: 'Traduci', exact: true }).click()
    // ! At least one group is in: stopped before that, the first one is rightly asked again.
    await expect(sheet.getByRole('status')).toHaveText(/^[1-9]\d* di 85 paragrafi$/)
    await sheet.getByRole('button', { name: 'Ferma' }).click()
    await expect(sheet.getByText('Si riprende da qui')).toBeVisible()
    const before = ollama.translated.length
    expect(before).toBeLessThan(85)
    const done = Number(/^\d+/.exec(await sheet.getByRole('status').innerText())?.[0])

    // The same file picked again is where it was left, in its language.
    // ! Not on Linux, only used by the checks: with no key to lock it, what is halfway is not kept.
    if (process.platform !== 'linux') {
      await sheet.getByRole('button', { name: 'Un altro file…' }).click()
      await expect(sheet.getByRole('status')).toHaveText(`${done} di 85 paragrafi`)
      if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/translate-half.png` })
    }
    await sheet.getByRole('button', { name: 'Continua' }).click()
    await expect(sheet.getByRole('status')).toHaveText('85 di 85 paragrafi')
    // Nothing done was asked again, but the group that was stopped and the one that came back wrong.
    expect(ollama.translated.filter((text) => text === 'Contratto di locazione')).toHaveLength(1)

    await sheet.getByText('1 paragrafo da controllare').click()
    await expect(sheet.getByText('Numeri o date diversi')).toBeVisible()
    await expect(sheet.getByText('IL CANONE MENSILE È DI 570,00 EURO.')).toBeVisible()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/translate-done.png` })

    // Never over the original.
    await sheet.getByRole('button', { name: 'Salva Word…' }).click()
    await expect(sheet.getByText('Non sono riuscito a salvarlo.')).toBeVisible()
    expect(docxText(await openZip(readFileSync(original))('word/document.xml'))).toContain('Contratto di locazione')
    await dialogs(app, original, made)
    await sheet.getByRole('button', { name: 'Salva Word…' }).click()
    await expect(sheet.getByText('Salvato. L’originale non è cambiato.')).toBeVisible()
    const read = openZip(readFileSync(made))
    const xml = await read('word/document.xml')
    expect(docxText(xml)).toMatch(/^CONTRATTO DI LOCAZIONE\nARTICOLO 1: .*VOCE \| IMPORTO\nCAUZIONE \| 1\.500,00$/s)
    expect(xml).toContain('w:val="Titolo1"')
    expect(await read('word/media/image1.png')).toBe('figura')
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

test('a PDF becomes a Word file with its title and its table, and goes on with the sheet closed', async ({ fioca }) => {
  const { app, window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'lume-e2e-translate-'))
  const [original, made] = [join(folder, 'listino.pdf'), join(folder, 'listino-en.docx')]
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const page = pdf.addPage([595, 842])
  const write = (text: string, x: number, y: number, size = 11) => page.drawText(text, { x, y, size, font })
  write('Listino del negozio', 60, 760, 24)
  write('I prezzi valgono fino a marzo e sono scritti con la loro', 60, 700)
  write('imposta compresa.', 60, 685)
  for (const [n, [what, price]] of [
    ['Articolo', 'Prezzo'],
    ['Lampada', '24,90'],
    ['Tavolo', '180,00']
  ].entries()) {
    write(what, 60, 640 - n * 16)
    write(price, 300, 640 - n * 16)
  }
  writeFileSync(original, await pdf.save())
  try {
    await expect(window.locator('#messaggio')).toBeEnabled()
    await dialogs(app, original, made)
    const sheet = await openSheet(window)
    await sheet.getByRole('button', { name: 'Scegli il file…' }).click()
    await sheet.getByRole('button', { name: 'Traduci', exact: true }).click()
    await window.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)
    await openSheet(window)
    await expect(sheet.getByText('Numeri, date e nomi tornano, e non manca nessun paragrafo.')).toBeVisible()
    await sheet.getByRole('button', { name: 'Salva Word…' }).click()
    await expect.poll(() => existsSync(made)).toBe(true)
    await expect(sheet.getByText('Salvato.')).toBeVisible()
    const text = docxText(await openZip(readFileSync(made))('word/document.xml'))
    expect(text).toContain('LISTINO DEL NEGOZIO')
    expect(text).toContain('I PREZZI VALGONO FINO A MARZO E SONO SCRITTI CON LA LORO IMPOSTA COMPRESA.')
    expect(text).toContain('ARTICOLO | PREZZO\nLAMPADA | 24,90\nTAVOLO | 180,00')
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
