// Asking about a passage selected in an answer.
import { expect, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

test('a selected passage can be explained or translated', async ({ fioca }) => {
  const { window, ollama } = fioca
  const answer = window.locator('#msg-faro-1 .markdown p')
  const explain = window.getByRole('button', { name: 'Chiedi su questo' })
  const translate = window.locator('button:not([aria-haspopup])', { hasText: 'Traduci' })

  // A selection in the question is not a quote.
  await window.locator('#msg-faro-0 [data-bolla]').selectText()
  await expect(explain).toBeHidden()

  await answer.selectText()
  await expect(window.getByText('«Una lente raccoglie la luce')).toBeVisible()
  await explain.click()
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()
  await expect(explain).toBeHidden()
  expect(ollama.questions.at(-1)).toContain('Spiegami questo passaggio')
  expect(ollama.questions.at(-1)).toContain('> Una lente raccoglie la luce')

  await answer.selectText()
  await translate.click()
  await expect(translate).toBeHidden()
  await expect.poll(() => ollama.questions.at(-1)).toContain('Traduci questo passaggio')
})
