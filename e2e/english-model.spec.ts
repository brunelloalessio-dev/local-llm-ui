// With Fioca in English the model is asked to follow the language of the message, not that of Fioca.
import { expect, test } from './app'

test.use({ extra: { language: 'en' } })

test('the instructions ask for the language of the person writing', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.getByText('Una lente raccoglie la luce')).toBeVisible()
  await window.locator('#messaggio').fill('Wie funktioniert ein Leuchtturm?')
  await window.locator('#messaggio').press('Enter')
  await expect.poll(() => ollama.systems.at(-1) ?? '').toContain('Always reply in the language the user writes in.')
  expect(ollama.systems.at(-1)).not.toContain('Lavori in italiano')
  expect(ollama.questions.at(-1)).toContain('Wie funktioniert ein Leuchtturm?')
})
