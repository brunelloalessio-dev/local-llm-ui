// Looking at what is attached: a photo and a PDF open over the chat.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

/** A picture of one pixel. */
const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4fyYNAAT/AjICkaCbAAAAAElFTkSuQmCC'

/**
 * A one page PDF with a line of text. pdf.js rebuilds the table of contents it lacks.
 *
 * @returns the file
 */
const pdf = () =>
  `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Resources<</Font<</F 4 0 R>>>>/Contents 5 0 R>>endobj
4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
5 0 obj<</Length 44>>stream
BT /F 24 Tf 30 100 Td (Preventivo) Tj ET
endstream endobj
trailer<</Root 1 0 R>>`

test('a photo and a PDF of a message open in the viewer', async ({ fioca }) => {
  const { window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'lume-e2e-file-'))
  // ! Real files: only a picked file has a path to be shown from.
  const photo = join(folder, 'punto.png')
  const document = join(folder, 'preventivo.pdf')
  writeFileSync(photo, Buffer.from(PIXEL, 'base64'))
  writeFileSync(document, pdf())

  await expect(window.locator('#messaggio')).toBeEnabled()
  for (const [entry, file] of [
    ['Foto', photo],
    ['Documento', document]
  ]) {
    await window.getByRole('button', { name: 'Allega' }).click()
    const chooser = window.waitForEvent('filechooser')
    await window.getByRole('menuitem', { name: entry, exact: true }).click()
    await (await chooser).setFiles(file)
  }
  // ! A PDF takes a moment to be read: sent before that, the message would leave without it.
  await expect(window.getByAltText('Foto allegata')).toBeVisible()
  await expect(window.getByText('preventivo.pdf')).toBeVisible()
  await window.locator('#messaggio').fill('Guarda questi')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()

  const viewer = window.getByRole('dialog')
  await window.getByRole('button', { name: 'Apri la foto' }).click()
  await viewer.getByRole('button', { name: 'Ingrandisci' }).click()
  await window.keyboard.press('Escape')
  await expect(viewer).toBeHidden()

  await window.getByRole('button', { name: 'preventivo.pdf', exact: true }).click()
  await expect(viewer.locator('canvas')).toBeVisible()
  await expect(viewer.getByRole('button', { name: 'Mostra nella cartella' })).toBeVisible()
  await expect
    .poll(() => viewer.locator('canvas').evaluate((node: HTMLCanvasElement) => node.width))
    .toBeGreaterThan(1000)
  if (process.env.SHOT) await window.waitForTimeout(1200)
  if (process.env.SHOT) await window.screenshot({ path: process.env.SHOT })

  // Gone from the disk: the text Fioca read is still there.
  rmSync(folder, { recursive: true, force: true })
  await viewer.getByRole('button', { name: 'Chiudi' }).click()
  await window.getByRole('button', { name: 'preventivo.pdf', exact: true }).click()
  await expect(viewer.getByText(/Preventivo/).last()).toBeVisible()
})
