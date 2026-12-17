// The built-in «/» commands (listed after the saved instructions, acting on the chat) and the
// sheet that opens from the context percentage.
import { expect, test } from './app'

test('a command is found with a slash, runs without going to the model and clears the box', async ({ fioca }) => {
  const { window } = fioca
  const box = window.locator('#messaggio')

  await box.fill('/rag')
  const option = window.getByRole('option', { name: /\/ragiona/ })
  await expect(option).toBeVisible()
  await expect(option.getByText('Comando')).toBeVisible()
  await box.press('Enter')
  await expect(box).toHaveValue('')
  await expect(option).toBeHidden()

  // «/modello» alone completes the word instead of running.
  await box.fill('/mod')
  await box.press('Enter')
  await expect(box).toHaveValue('/modello ')
})

test('the context percentage opens a sheet that says where the context goes', async ({ fioca }) => {
  const { window } = fioca
  await window.getByText('Come funziona un faro?').click()
  await window.getByRole('button', { name: /^contesto \d+%$/ }).click()
  const sheet = window.getByRole('dialog', { name: 'Dove va il contesto' })
  await expect(sheet.getByText('Istruzioni e strumenti (circa)')).toBeVisible()
  await expect(sheet.getByText(/Oltre il 70%/)).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
})
