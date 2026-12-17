// A message sent while an answer is being written waits and leaves when the answer is over.
import { expect, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

test('a message sent during an answer is queued, can be cancelled and leaves when the answer ends', async ({
  fioca
}) => {
  const { window, ollama } = fioca
  const held = ollama.hold('Di giorno il faro')
  const box = window.locator('#messaggio')

  await box.fill('E di giorno?')
  await box.press('Enter')
  await expect(window.getByText('Di giorno il faro')).toBeVisible()

  // Written and sent while the model works: it stays in the box with a line saying it is queued.
  await box.fill('E di notte?')
  await box.press('Enter')
  const note = window.getByRole('status').filter({ hasText: 'In coda' })
  await expect(note).toBeVisible()
  await expect(box).toHaveValue('E di notte?')

  // Cancelling leaves the message in the box and nothing goes out.
  await note.getByRole('button', { name: 'Annulla' }).click()
  await expect(note).toBeHidden()

  await box.press('Enter')
  await expect(note).toBeVisible()
  ollama.replies.push(FAKE_REPLY)
  await window.getByRole('button', { name: 'Interrompi' }).click()
  await expect.poll(() => held.dropped).toBe(true)

  // The answer is over: the queued question leaves by itself and the box empties.
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()
  await expect(box).toHaveValue('')
  expect(ollama.questions.at(-1)).toContain('E di notte?')
})
