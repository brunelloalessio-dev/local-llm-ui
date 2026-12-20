// «Parla con Fioca»: the button opens the full screen with the candle, and the big button closes it.
import { expect, test } from './app'

/** Opens «Parla con Fioca» from the voice menu next to the microphone. */
async function openTalk(window: import('@playwright/test').Page) {
  await window.getByRole('button', { name: 'Voce e riunioni' }).click()
  await window.getByRole('menuitem', { name: 'Parla con Fioca' }).click()
}

test('Talk to Fioca opens full screen and stops with the big button or Esc', async ({ fioca }) => {
  const { window } = fioca
  await openTalk(window)
  const screen = window.getByRole('dialog', { name: 'Parla con Fioca' })
  await expect(screen).toBeVisible()
  await expect(screen.locator('canvas')).toBeVisible()
  await screen.getByRole('button', { name: 'Ferma' }).click()
  await expect(screen).toBeHidden()

  await openTalk(window)
  await expect(screen).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(screen).toBeHidden()
})
