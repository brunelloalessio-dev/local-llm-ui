// "Modifica": the last question goes back to the box, is changed and sent again.
import { expect, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

const OLD_QUESTION = 'Come funziona un faro?'
const NEW_QUESTION = 'Chi accende un faro?'

test('editing the last question replaces the whole turn', async ({ fioca }) => {
  const { window, ollama } = fioca

  await window.getByRole('button', { name: 'Modifica', exact: true }).click()

  const box = window.locator('#messaggio')
  await expect(box).toHaveValue(OLD_QUESTION)
  await expect(window.getByText('Una lente raccoglie la luce')).toBeHidden()

  await box.fill(NEW_QUESTION)
  await box.press('Enter')

  await expect(window.getByText(FAKE_REPLY)).toBeVisible()
  await expect(window.locator('[data-bolla]')).toHaveText([NEW_QUESTION])
  expect(ollama.questions).toHaveLength(1)
  expect(ollama.questions[0]).toContain(NEW_QUESTION)
  // The model must not see the old turn any more.
  expect(ollama.contexts[0]).not.toContain(OLD_QUESTION)
  expect(ollama.contexts[0]).not.toContain('Una lente raccoglie la luce')
})
