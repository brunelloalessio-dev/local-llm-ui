// "Rifai": the last answer is written again, and the old one stays reachable.
import { expect, test } from './app'

const FIRST = 'Una lente raccoglie la luce'
const SECOND = 'Uno specchio gira intorno alla lampada.'

test('redoing an answer asks again and keeps the old version', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(SECOND)

  await window.getByRole('button', { name: 'Rifai' }).click()

  await expect(window.getByText(SECOND)).toBeVisible()
  await expect(window.getByText('2 di 2')).toBeVisible()
  await expect(window.getByText(FIRST)).toBeHidden()
  expect(ollama.questions).toHaveLength(1)
  expect(ollama.questions[0]).toContain('Come funziona un faro?')

  await window.getByRole('button', { name: 'Risposta precedente' }).click()
  await expect(window.getByText('1 di 2')).toBeVisible()
  await expect(window.getByText(FIRST)).toBeVisible()
  await expect(window.getByText(SECOND)).toBeHidden()
})
