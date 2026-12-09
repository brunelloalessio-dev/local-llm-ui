// The Stop button, while an answer is being written.
import { expect, test } from './app'

test('stopping keeps the half answer and frees the box', async ({ fioca }) => {
  const { window, ollama } = fioca
  const held = ollama.hold('Di giorno il faro')

  const box = window.locator('#messaggio')
  await expect(box).toBeEnabled()
  await box.fill('E di giorno?')
  await box.press('Enter')
  await expect(window.getByText('Di giorno il faro')).toBeVisible()

  await window.getByRole('button', { name: 'Interrompi' }).click()

  await expect(window.getByRole('button', { name: 'Invia' })).toBeVisible()
  await expect(window.getByRole('button', { name: 'Rifai', exact: true })).toBeVisible()
  // The model must really stop working, not only the screen.
  await expect.poll(() => held.dropped).toBe(true)

  // Reloading shows what was saved, not what was left on screen.
  await window.reload()
  await expect(window.getByText('Di giorno il faro')).toBeVisible()
})
