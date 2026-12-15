// The line under an answer about a document that names figures the document does not hold.
import { expect, test } from './app'

test('a figure the document does not hold is named under the answer', async ({ fioca }) => {
  const { window, ollama } = fioca
  const box = window.locator('#messaggio')
  await expect(box).toBeEnabled()
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (
    await chooser
  ).setFiles({
    name: 'polizza.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Premio annuo 480 euro, scadenza 15/03/2027.')
  })
  // The file is read before it can go with the message.
  await expect(window.getByRole('button', { name: 'Togli polizza.txt' })).toBeVisible()
  ollama.replies.push('Il premio è di 1.250 euro e scade il 15 marzo 2027.')
  await box.fill('Quanto pago?')
  await box.press('Enter')
  await expect(window.getByText('Non trovo nel documento: 1.250 euro')).toBeVisible()
  await window.screenshot({ path: process.env.SHOT || 'test-results/unchecked.png' })
})
