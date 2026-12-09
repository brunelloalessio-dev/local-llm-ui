// "Rifai": the last answer is written again, and the old one stays reachable.
import { expect, test } from './app'
import { OTHER_MODEL } from './fakeOllama'

const FIRST = 'Una lente raccoglie la luce'
const SECOND = 'Uno specchio gira intorno alla lampada.'

test('redoing an answer asks again and keeps the old version', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(SECOND)

  await window.getByRole('button', { name: 'Rifai', exact: true }).click()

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

test('redoing with another model asks that model, and the answers show who wrote them', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(SECOND)

  await window.getByRole('button', { name: 'Rifai con…' }).click()
  await window.getByRole('menuitem').first().click()

  await expect(window.getByText(SECOND)).toBeVisible()
  expect(ollama.asked).toHaveLength(1)
  expect(ollama.asked[0].model).toBe(OTHER_MODEL)
  await expect(window.getByText(`2 di 2 · ${OTHER_MODEL}`)).toBeVisible()
})

test('branching copies the chat up to that answer into a new chat', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Dirama' }).first().click()
  await expect(window.getByText(FIRST)).toBeVisible()
  // The original and the copy are both kept.
  const count = await window.evaluate(async () => {
    const api = (globalThis as unknown as { lume: { getState: () => Promise<{ conversations: unknown[] }> } }).lume
    return (await api.getState()).conversations.length
  })
  expect(count).toBe(2)
})
