// A copy of a document with the personal data covered: what was covered is listed, the Word file is new and clean.
import { officeText } from '../src/shared/office/officeText'
import { expect, test } from './app'

const TEXT =
  'Il sottoscritto Mario Rossi, RSSMRA80A01H501U.\nBonifico su IT60X0542811101000000123456, mario@esempio.it.'

test('the copy covers the personal data and saves it in a new Word file', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles({ name: 'delega.txt', mimeType: 'text/plain', buffer: Buffer.from(TEXT) })
  await window.locator('#messaggio').fill('Guarda')
  await window.getByRole('button', { name: 'Invia' }).click()
  await window.getByRole('button', { name: 'delega.txt', exact: true }).click()
  await window.getByRole('button', { name: 'Copia senza dati personali' }).click()
  const sheet = window.getByRole('dialog', { name: 'Copia senza dati personali' })
  await expect(sheet.getByRole('list', { name: 'Dati coperti' })).toContainText('1 IBAN coperto:')
  await expect(sheet.getByText(/Il sottoscritto Mario Rossi, \[CF_1\]/)).toBeVisible()
  if (process.env.SHOT) {
    await window.waitForTimeout(600)
    await window.screenshot({ path: `${process.env.SHOT}/redacted.png` })
  }

  // Electron raises no download event: the bytes are caught as the page hands them over.
  await window.evaluate(() => {
    const make = URL.createObjectURL.bind(URL)
    URL.createObjectURL = (blob) => {
      void (blob as Blob).arrayBuffer().then((bytes) => {
        ;(globalThis as unknown as { saved: number[] }).saved = Array.from(new Uint8Array(bytes))
      })
      return make(blob)
    }
  })
  await sheet.getByRole('button', { name: 'Salva Word…' }).click()
  await expect
    .poll(() => window.evaluate(() => (globalThis as unknown as { saved?: number[] }).saved?.length ?? 0))
    .toBeGreaterThan(100)
  const bytes = await window.evaluate(() => (globalThis as unknown as { saved: number[] }).saved)
  const saved = await officeText(new Uint8Array(bytes), 'docx')
  expect(saved).toContain('[IBAN_1]')
  expect(saved).not.toMatch(/RSSMRA|IT60|mario@/)

  await window.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(window.getByRole('dialog', { name: 'delega.txt' })).toBeVisible()
})
