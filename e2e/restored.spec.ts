// The notice above the chat after a startup that found the chats file damaged and went back to a
// daily copy. «Ho capito» hides it for good.
import { expect, test } from './app'

test.use({ extra: { settings: { restoredFrom: '2026-12-14' } } })

test('the chats back from a copy are said above the chat until dismissed', async ({ fioca }) => {
  const { window } = fioca
  const notice = window.getByText(/le chat sono tornate dalla copia del 14 dicembre/)
  await expect(notice).toBeVisible()
  await window.getByRole('button', { name: 'Ho capito' }).click()
  await expect(notice).toHaveCount(0)
  await window.reload()
  await expect(window.locator('#messaggio')).toBeEnabled()
  await expect(notice).toHaveCount(0)
})
