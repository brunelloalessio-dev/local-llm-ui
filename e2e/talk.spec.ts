// «Parla con Fioca»: the button opens the full screen with the candle, and the big button closes it.
import { expect, test } from './app'

test('Talk to Fioca opens full screen and stops with the big button or Esc', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Parla con Fioca' }).click()
  const screen = window.getByRole('dialog', { name: 'Parla con Fioca' })
  await expect(screen).toBeVisible()
  await expect(screen.locator('canvas')).toBeVisible()
  await screen.getByRole('button', { name: 'Ferma' }).click()
  await expect(screen).toBeHidden()

  await window.getByRole('button', { name: 'Parla con Fioca' }).click()
  await expect(screen).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(screen).toBeHidden()
})
