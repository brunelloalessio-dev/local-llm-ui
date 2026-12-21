// The PDF card: two attached PDFs joined, a page turned and one taken out, and the click that saves the new file.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PDFDocument } from '@cantoo/pdf-lib'
import type { ElectronApplication, Page } from '@playwright/test'
import { expect, test } from './app'

/** Writes a PDF with text on every page: page `n` is `200 + n` points wide, to know it again in the result. */
async function makePdf(path: string, pages: number, form = false): Promise<void> {
  const pdf = await PDFDocument.create()
  for (let number = 1; number <= pages; number += 1) {
    const page = pdf.addPage([200 + number, 280])
    page.drawText(`Pagina ${number}`, { x: 30, y: 140, size: 24 })
    if (form) {
      pdf.getForm().createTextField('Nome').addToPage(page, { x: 20, y: 60, width: 150, height: 20 })
      pdf.getForm().createTextField('Cognome').addToPage(page, { x: 20, y: 20, width: 150, height: 20 })
    }
  }
  writeFileSync(path, await pdf.save())
}

/** Attaches the files and sends a message. */
async function send(window: Page, files: string[], text: string): Promise<void> {
  await expect(window.locator('#messaggio')).toBeEnabled()
  for (const file of files) {
    await window.getByRole('button', { name: 'Allega' }).click()
    const chooser = window.waitForEvent('filechooser')
    await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
    await (await chooser).setFiles(file)
    await expect(window.getByText(file.split(/[\\/]/).pop()!)).toBeVisible()
  }
  await window.locator('#messaggio').fill(text)
  await window.getByRole('button', { name: 'Invia' }).click()
}

/** Makes the system's save dialog answer at once with a path. */
const saveTo = (app: ElectronApplication, path: string) =>
  app.evaluate(({ dialog }, filePath) => {
    dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
  }, path)

test('two PDFs become one, with a page turned and one taken out on the card', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-pdf-'))
  const [one, two, target] = ['contratto.pdf', 'allegato.pdf', 'unito.pdf'].map((name) => join(folder, name))
  await makePdf(one, 3)
  await makePdf(two, 2)
  ollama.replies.push({ tool: 'lavora_pdf', args: { operazione: 'unisci' } }, 'Ti ho preparato il PDF unito.')
  await send(window, [one, two], 'Uniscili in un PDF solo')

  await expect(window.getByText('Unisci 2 PDF')).toBeVisible()
  await expect(window.getByText('5 pagine')).toBeVisible()
  // The small pages are drawn: a canvas keeps its first size, 300 × 150, until then.
  await expect
    .poll(() =>
      window
        .locator('.answer-card canvas')
        .first()
        .evaluate((item) => (item as HTMLCanvasElement).height)
    )
    .toBe(320)
  await window.getByRole('button', { name: 'Pagina 1 di contratto.pdf' }).click()
  await window.getByRole('button', { name: 'Gira', exact: true }).click()
  await window.getByRole('button', { name: 'Pagina 2 di contratto.pdf' }).click()
  await window.getByRole('button', { name: 'Togli', exact: true }).click()
  await expect(window.getByText('4 pagine')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/pdf-card.png` })

  await saveTo(app, target)
  await window.getByRole('button', { name: 'Salva PDF…' }).click()
  await expect(window.getByText('PDF salvato: unito.pdf')).toBeVisible()
  const pages = (await PDFDocument.load(readFileSync(target))).getPages()
  expect(pages.map((page) => [page.getWidth(), page.getRotation().angle])).toEqual([
    [201, 90],
    [203, 0],
    [201, 0],
    [202, 0]
  ])
  rmSync(folder, { recursive: true, force: true })
})

test('a form is filled from the chat, corrected on the card and saved', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-pdf-'))
  const [form, target] = ['modulo.pdf', 'fatto.pdf'].map((name) => join(folder, name))
  await makePdf(form, 1, true)
  ollama.replies.push(
    { tool: 'lavora_pdf', args: { operazione: 'compila' } },
    { tool: 'lavora_pdf', args: { operazione: 'compila', campi: { Nome: 'Ada' } } },
    'Ho compilato il modulo.'
  )
  await send(window, [form], 'Compila il modulo: mi chiamo Ada')
  await expect(window.locator('.card-head', { hasText: 'Compila il modulo' })).toBeVisible()
  // The first call had no values: the model was told the names of the fields.
  expect(ollama.contexts.some((context) => context.includes('Nome; Cognome'))).toBe(true)
  await expect(window.getByRole('textbox', { name: 'Nome', exact: true })).toHaveValue('Ada')
  await window.getByText('Un altro campo').click()
  await window.getByRole('textbox', { name: 'Cognome' }).fill('Lovelace')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/pdf-form.png` })
  await saveTo(app, target)
  await window.getByRole('button', { name: 'Salva PDF…' }).click()
  await expect(window.getByText('PDF salvato: fatto.pdf')).toBeVisible()
  const fields = (await PDFDocument.load(readFileSync(target))).getForm()
  expect([fields.getTextField('Nome').getText(), fields.getTextField('Cognome').getText()]).toEqual(['Ada', 'Lovelace'])
  rmSync(folder, { recursive: true, force: true })
})

test('a signature drawn by hand is dragged where it goes, and stays for the next PDF', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-pdf-'))
  const [paper, target] = ['contratto.pdf', 'firmato.pdf'].map((name) => join(folder, name))
  await makePdf(paper, 2)
  ollama.replies.push({ tool: 'lavora_pdf', args: { operazione: 'firma' } }, 'Metti la firma sulla pagina.')
  await send(window, [paper], 'Voglio firmare il contratto')
  await window.getByRole('button', { name: 'Metti la firma' }).click()
  const pad = window.getByRole('img', { name: 'Disegna qui la firma' })
  const box = (await pad.boundingBox())!
  await window.mouse.move(box.x + 100, box.y + 120)
  await window.mouse.down()
  for (const [x, y] of [
    [140, 60],
    [160, 150],
    [220, 80],
    [300, 130]
  ])
    await window.mouse.move(box.x + x, box.y + y, { steps: 4 })
  await window.mouse.up()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/sign-pad.png` })
  await window.getByRole('checkbox', { name: /Tienila/ }).check()
  await window.getByRole('button', { name: 'Usa questa firma' }).click()
  // A computer that cannot lock secrets (Linux without a keyring, as on GitHub) does not keep it, and says so.
  const canKeep = await app.evaluate(({ safeStorage }) => safeStorage.isEncryptionAvailable())
  const notKept = window.getByText('il computer non riesce a tenerla')
  if (canKeep) await expect(notKept).toHaveCount(0)
  else await expect(notKept).toBeVisible()

  // It lands by itself on the last page; then it follows the mouse.
  await expect(window.getByText('2 di 2')).toBeVisible()
  const signature = window.getByRole('button', { name: /^La firma\./ })
  const before = (await signature.boundingBox())!
  await window.mouse.move(before.x + 20, before.y + 10)
  await window.mouse.down()
  await window.mouse.move(before.x - 30, before.y - 40, { steps: 5 })
  await window.mouse.up()
  const after = (await signature.boundingBox())!
  expect(Math.round(after.x - before.x)).toBe(-50)
  expect(Math.round(after.y - before.y)).toBe(-50)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/sign-page.png` })
  await window.keyboard.press('Escape')
  await expect(window.getByText('Firma a pagina 2')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/sign-card.png` })
  await saveTo(app, target)
  await window.getByRole('button', { name: 'Salva PDF…' }).click()
  await expect(window.getByText('PDF salvato: firmato.pdf')).toBeVisible()
  const [first, second] = (await PDFDocument.load(readFileSync(target))).getPages()
  const picture = /\/XObject <<\s*\/\w/
  expect(first.node.Resources()?.toString()).not.toMatch(picture)
  expect(second.node.Resources()?.toString()).toMatch(picture)

  // The next PDF opens on the page at once with the signature kept, or on the empty sheet if it could not be.
  ollama.replies.push({ tool: 'lavora_pdf', args: { operazione: 'firma' } }, 'Ecco.')
  await window.locator('#messaggio').fill('Firmalo di nuovo')
  await window.getByRole('button', { name: 'Invia' }).click()
  await window.getByRole('button', { name: 'Metti la firma' }).click()
  await expect(canKeep ? signature : pad).toBeVisible()
  rmSync(folder, { recursive: true, force: true })
})

test('photos become a numbered PDF from the card', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-pdf-'))
  const target = join(folder, 'foto.pdf')
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Foto', exact: true }).click()
  await (
    await chooser
  ).setFiles({
    name: 'foglio.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4fyYNAAT/AjICkaCbAAAAAElFTkSuQmCC',
      'base64'
    )
  })
  await expect(window.getByAltText('Foto allegata')).toBeVisible()
  ollama.replies.push({ tool: 'lavora_pdf', args: { operazione: 'foto_in_pdf' } }, 'Ecco il PDF.')
  await window.locator('#messaggio').fill('Fanne un PDF')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.locator('.card-head', { hasText: 'Foto in PDF' })).toBeVisible()
  await expect(window.getByRole('button', { name: 'Foto 1', exact: true })).toBeVisible()
  await window.getByRole('button', { name: /^Numeri di pagina/ }).click()
  await window.getByRole('menuitemradio', { name: 'Numeri al centro' }).click()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/photo-pdf.png` })
  await saveTo(app, target)
  await window.getByRole('button', { name: 'Salva PDF…' }).click()
  await expect(window.getByText('PDF salvato: foto.pdf')).toBeVisible()
  expect((await PDFDocument.load(readFileSync(target))).getPageCount()).toBe(1)
  rmSync(folder, { recursive: true, force: true })
})
