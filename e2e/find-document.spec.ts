// Finding words inside an open document: the pages of a PDF, and a book on the phone.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Locator, Page } from '@playwright/test'
import { degrees, PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { devices, webkit } from '@playwright/test'
import { makeEpub } from '../test/epubFile'
import { expect, skipNews, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

/** Three pages: the words looked for are twice on the first, never on the second, once on the third, which is turned. */
async function policy(): Promise<Buffer> {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const pages = [['La città paga la quota.', 'CITTA e quota fissa'], ['Pagina di mezzo'], ['In fondo, la città.']]
  for (const [index, lines] of pages.entries()) {
    const page = pdf.addPage([420, 595])
    lines.forEach((line, at) => page.drawText(line, { x: 40, y: 500 - at * 40, size: 20, font }))
    if (index === 2) page.setRotation(degrees(90))
  }
  return Buffer.from(await pdf.save())
}

/** Attaches a document and sends it, so that it can be opened from the chat. */
async function send(window: Page, file: string | { name: string; mimeType: string; buffer: Buffer }): Promise<void> {
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles(file as string)
  await expect(window.getByText(/\.(pdf|epub)$/)).toBeVisible()
  await window.locator('#messaggio').fill('Guarda questo')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()
}

/** The words coloured as the match shown, and whether they are over the page that is drawn. */
const shown = (page: Page) =>
  page.evaluate(() => {
    const range = [...(CSS.highlights.get('document-found-now') ?? [])][0] as Range | undefined
    if (!range) return null
    const at = range.getBoundingClientRect()
    const paper = document.querySelector('[role=dialog] canvas')?.getBoundingClientRect()
    const over = !paper || (at.left >= paper.left && at.right <= paper.right && at.top >= paper.top)
    return { words: range.toString(), over, seen: at.width > 0 && at.top > 0 && at.bottom < innerHeight }
  })
const count = (viewer: Locator, text: string) => expect(viewer.getByRole('status').getByText(text)).toBeVisible()

test('words are found on every page of a PDF, and Escape closes the search alone', async ({ fioca }) => {
  const { window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'lume-e2e-find-'))
  try {
    const file = join(folder, 'polizza.pdf')
    writeFileSync(file, await policy())
    await send(window, file)
    await window.getByRole('button', { name: 'polizza.pdf', exact: true }).click()
    const viewer = window.getByRole('dialog', { name: 'polizza.pdf' })
    await expect(viewer.locator('canvas')).toBeVisible()

    await window.keyboard.press('ControlOrMeta+f')
    const field = viewer.getByRole('textbox', { name: 'Cerca nel documento' })
    await expect(field).toBeFocused()
    await field.fill('citta')
    await count(viewer, '1 di 3')
    await expect.poll(() => shown(window)).toEqual({ words: 'città', over: true, seen: true })
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/find-pdf.png` })
    await field.press('Enter')
    await count(viewer, '2 di 3')
    await expect.poll(() => shown(window)).toEqual({ words: 'CITTA', over: true, seen: true })
    // The third is two pages on, and that page is turned on its side.
    await field.press('Enter')
    await expect(viewer.getByText('3 di 3', { exact: true })).toHaveCount(2)
    await expect.poll(() => shown(window)).toEqual({ words: 'città', over: true, seen: true })
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/find-pdf-turned.png` })
    await field.press('Enter')
    await count(viewer, '1 di 3')
    await field.press('Shift+Enter')
    await count(viewer, '3 di 3')
    // The pages can still be turned by hand.
    await viewer.getByRole('button', { name: 'Pagina precedente' }).click()
    await expect(viewer.getByText('2 di 3', { exact: true })).toBeVisible()
    await field.fill('balena')
    await count(viewer, 'Nessun risultato')

    await viewer.getByRole('button', { name: 'Successivo' }).focus()
    await window.keyboard.press('Escape')
    await expect(field).toHaveCount(0)
    await expect(viewer).toBeVisible()
    expect(await shown(window)).toBeNull()
    await window.keyboard.press('Escape')
    await expect(viewer).toHaveCount(0)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

test('a word on the last page of a long PDF is found in a few seconds', async ({ fioca }) => {
  const { window } = fioca
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  for (let number = 1; number <= 250; number++) {
    const page = pdf.addPage([420, 595])
    for (let line = 0; line < 30; line++)
      page.drawText(`Articolo ${number}.${line}: condizioni generali.`, { x: 30, y: 560 - line * 18, size: 10, font })
    if (number === 250) page.drawText('Clausola del faro', { x: 30, y: 12, size: 10, font })
  }
  const folder = mkdtempSync(join(tmpdir(), 'lume-e2e-long-'))
  try {
    const file = join(folder, 'contratto.pdf')
    writeFileSync(file, await pdf.save())
    await send(window, file)
    await window.getByRole('button', { name: 'contratto.pdf', exact: true }).click()
    const viewer = window.getByRole('dialog', { name: 'contratto.pdf' })
    await expect(viewer.locator('canvas')).toBeVisible()
    await window.keyboard.press('ControlOrMeta+f')
    const started = Date.now()
    await viewer.getByRole('textbox', { name: 'Cerca nel documento' }).fill('clausola del faro')
    await expect(viewer.getByRole('status').getByText('1 di 1')).toBeVisible({ timeout: 20_000 })
    console.log(`250 pages searched in ${Date.now() - started} ms`)
    await expect(viewer.getByText('250 di 250', { exact: true })).toBeVisible()
    await expect.poll(async () => (await shown(window))?.words).toBe('Clausola del faro')
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

test('on the phone the lens finds words in a book', async ({ fioca }) => {
  const { window, address } = fioca
  await send(window, { name: 'faro.epub', mimeType: 'application/epub+zip', buffer: Buffer.from(makeEpub()) })
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    await phone.getByRole('button', { name: 'faro.epub', exact: true }).tap()
    const viewer = phone.getByRole('dialog', { name: 'faro.epub' })
    await viewer.getByRole('button', { name: 'Cerca nel documento' }).tap()
    await viewer.getByRole('textbox', { name: 'Cerca nel documento' }).fill('nostromo')
    await expect(viewer.getByRole('status')).toContainText('1 di')
    await expect.poll(() => shown(phone)).toEqual({ words: 'Nostromo', over: true, seen: true })
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/find-phone.png` })
    await viewer.getByRole('button', { name: 'Chiudi ricerca' }).tap()
    await expect(viewer).toBeVisible()
  } finally {
    await browser.close()
  }
})
