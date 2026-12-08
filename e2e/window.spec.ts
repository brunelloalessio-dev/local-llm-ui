// The window of the app, from opening it to reading a reply.
import { expect, SEEDED_TITLE, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

test('the app opens, a message is sent and the reply arrives', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.getByText(SEEDED_TITLE).first()).toBeVisible()

  const box = window.locator('#messaggio')
  await expect(box).toBeEnabled()
  await box.fill('E di giorno?')
  await box.press('Enter')

  await expect(window.getByText(FAKE_REPLY)).toBeVisible()
  await expect(box).toHaveValue('')
  // The time goes at the end of the message, so the question is only its start.
  expect(ollama.questions[0]).toContain('E di giorno?')
})
