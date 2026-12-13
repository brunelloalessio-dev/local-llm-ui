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
  await window.getByRole('button', { name: 'Altro' }).first().click()
  await window.getByRole('menuitem', { name: 'Questa chat' }).click()
  await window.getByRole('menuitem', { name: 'Dirama' }).click()
  await expect(window.getByText(FIRST)).toBeVisible()
  // The original and the copy are both kept.
  const count = await window.evaluate(async () => {
    const api = (globalThis as unknown as { lume: { getState: () => Promise<{ conversations: unknown[] }> } }).lume
    return (await api.getState()).conversations.length
  })
  expect(count).toBe(2)
})

test('«Più corta» redoes the answer with the old one and the instruction, and shows only the question', async ({
  fioca
}) => {
  const { window, ollama } = fioca
  ollama.replies.push('Un fascio di luce.')

  await window.getByRole('button', { name: 'Riscrivi' }).click()
  await window.getByRole('menuitem', { name: 'Più corta' }).click()

  await expect(window.getByText('Un fascio di luce.')).toBeVisible()
  expect(ollama.questions).toHaveLength(1)
  expect(ollama.questions[0]).toContain('Come funziona un faro?')
  expect(ollama.questions[0]).toContain(FIRST)
  expect(ollama.questions[0]).toContain('più breve')
  // The chat shows the user's own words, not the hidden instruction.
  await expect(window.getByText('Riscrivi quella risposta')).toBeHidden()
  await expect(window.getByText('2 di 2')).toBeVisible()
})

test('«Traduci» offers the languages and asks for the one picked', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push('A lens gathers the light.')

  await window.getByRole('button', { name: 'Riscrivi' }).click()
  await window.getByRole('menuitem', { name: 'Traduci' }).click()
  await window.getByRole('menuitem', { name: 'English' }).click()

  await expect(window.getByText('A lens gathers the light.')).toBeVisible()
  expect(ollama.questions[0]).toContain('traducendola in English')
})
