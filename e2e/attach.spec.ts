// Photos and documents attached from the composer.
import type { Page } from '@playwright/test'
import { makeDocx, makeXlsx } from '../test/officeFiles'
import { expect, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

/** A picture of one pixel. */
const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4fyYNAAT/AjICkaCbAAAAAElFTkSuQmCC'

/**
 * Picks files through the «Allega» menu, as a person would.
 *
 * @param window The page of the app.
 * @param entry Which entry of the menu to choose.
 * @param files Names and contents of the files picked.
 */
async function attach(
  window: Page,
  entry: 'Foto' | 'Documento',
  files: { name: string; mimeType: string; buffer: Buffer }[]
) {
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: entry, exact: true }).click()
  await (await chooser).setFiles(files)
}

/**
 * A made-up text file.
 *
 * @param name Its name.
 * @param text What it says.
 * @returns the file as the file chooser wants it
 */
const note = (name: string, text: string) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(text) })

test('a photo is attached, removed, attached again and sent', async ({ fioca }) => {
  const { window, ollama } = fioca
  const photo = { name: 'punto.png', mimeType: 'image/png', buffer: Buffer.from(PIXEL, 'base64') }
  const preview = window.getByAltText('Foto allegata')
  const send = window.getByRole('button', { name: 'Invia' })
  await expect(window.locator('#messaggio')).toBeEnabled()
  await expect(send).toBeDisabled()

  await attach(window, 'Foto', [photo])
  await expect(preview).toBeVisible()
  await expect(send).toBeEnabled()
  await window.getByRole('button', { name: 'Togli la foto' }).click()
  await expect(preview).toBeHidden()
  await expect(send).toBeDisabled()

  await attach(window, 'Foto', [photo])
  await expect(preview).toBeVisible()
  await send.click()
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()
  await expect(preview).toBeHidden()
  expect(ollama.asked.at(-1)?.images).toBe(1)
})

test('a pasted picture is attached', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').evaluate((box, pixel) => {
    const bytes = Uint8Array.from(atob(pixel), (char) => char.charCodeAt(0))
    const data = new DataTransfer()
    data.items.add(new File([bytes], 'punto.png', { type: 'image/png' }))
    box.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  }, PIXEL)
  await expect(window.getByAltText('Foto allegata')).toBeVisible()
})

test('four documents at most are attached, and what is left is sent', async ({ fioca }) => {
  const { window, ollama } = fioca
  const box = window.locator('#messaggio')
  await expect(box).toBeEnabled()

  await attach(window, 'Documento', [{ name: 'foto.bin', mimeType: 'application/zip', buffer: Buffer.from('x') }])
  await expect(window.getByText('Usa un PDF, un file Word o Excel, un file audio o un file di testo.')).toBeVisible()

  await attach(window, 'Documento', [
    note('primo.txt', 'Il guardiano sale alle sei.'),
    note('secondo.txt', 'La lampada si cambia a marzo.'),
    note('terzo.txt', 'Il vetro si pulisce a giugno.'),
    note('quarto.txt', 'La porta si chiude alle dieci.'),
    note('quinto.txt', 'Non deve entrare.')
  ])
  await expect(window.getByText('Puoi allegare quattro documenti.')).toBeVisible()
  await expect(window.getByText('quarto.txt')).toBeVisible()
  await expect(window.getByText('quinto.txt')).toBeHidden()

  await window.getByRole('button', { name: 'Togli primo.txt' }).click()
  await expect(window.getByText('primo.txt')).toBeHidden()

  await box.fill('Quando si cambia?')
  await box.press('Enter')
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()
  expect(ollama.questions.at(-1)).toContain('La lampada si cambia a marzo.')
  expect(ollama.questions.at(-1)).toContain('Il vetro si pulisce a giugno.')
  expect(ollama.questions.at(-1)).toContain('La porta si chiude alle dieci.')
  expect(ollama.questions.at(-1)).not.toContain('Il guardiano sale alle sei.')
  expect(ollama.questions.at(-1)).not.toContain('Non deve entrare.')
})

test('a Word and an Excel file are read and their text is sent', async ({ fioca }) => {
  const { window, ollama } = fioca
  const box = window.locator('#messaggio')
  await expect(box).toBeEnabled()
  const mimeType = 'application/octet-stream'

  await attach(window, 'Documento', [{ name: 'rotto.docx', mimeType, buffer: Buffer.from('non sono un documento') }])
  await expect(window.getByText('Questo file non si legge.', { exact: false })).toBeVisible()

  const docx = makeDocx('<w:p><w:r><w:t>La nebbia arriva a novembre.</w:t></w:r></w:p>')
  const xlsx = makeXlsx('<row><c t="inlineStr"><is><t>Olio per la lampada</t></is></c><c><v>12</v></c></row>')
  await attach(window, 'Documento', [
    { name: 'diario.docx', mimeType, buffer: docx },
    { name: 'conti.xlsx', mimeType, buffer: xlsx }
  ])
  await expect(window.getByText('conti.xlsx')).toBeVisible()
  await box.fill('Che cosa dicono?')
  await box.press('Enter')
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()
  expect(ollama.questions.at(-1)).toContain('La nebbia arriva a novembre.')
  expect(ollama.questions.at(-1)).toContain('Olio per la lampada\t12')
})
