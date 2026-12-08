// What the computer says while preparing itself, in English.
import { expect, test } from './app'

test.use({ extra: { language: 'en' } })

test('the trial of the model asks and reports in English', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.getByText('Una lente raccoglie la luce')).toBeVisible()
  ollama.replies.push('')
  const result = await window.evaluate(() => (globalThis as any).lume.preparazione.prova())
  expect(result.errore).toBe('The model answered nothing.')
  expect(ollama.questions.at(-1)).toContain('Introduce yourself.')
})
