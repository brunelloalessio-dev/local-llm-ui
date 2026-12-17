// The hour of a message shows when the pointer is over it; a chat from before the hour was kept shows none.
import { expect, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

test('a new message shows its hour on hover and old ones show nothing', async ({ fioca }) => {
  const { window } = fioca
  // The chat opened by default was saved before messages carried an hour.
  await expect(window.locator('time')).toHaveCount(0)

  const box = window.locator('#messaggio')
  await box.fill('Che ore sono al faro?')
  await box.press('Enter')
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()

  const bubble = window.locator('[data-bolla]', { hasText: 'Che ore sono al faro?' })
  await bubble.hover()
  await expect(window.locator('time').first()).toHaveText(/^\d{2}[:.]\d{2}$/)
  await expect(window.locator('time')).toHaveCount(2)
})
