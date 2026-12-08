// The steps the computer writes above an answer, in English.
import { expect, test } from './app'

test.use({ extra: { language: 'en' } })

test('a sum and a search that cannot run are told in English', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.getByText('Una lente raccoglie la luce')).toBeVisible()
  ollama.replies.push(
    { tool: 'calcola', args: { espressione: '2+2' } },
    // Web search is off in this chat: the model asks for it anyway and is told no.
    { tool: 'web_search', args: { query: 'lighthouse' } },
    'Four.'
  )
  await window.locator('#messaggio').fill('How much is 2+2?')
  await window.locator('#messaggio').press('Enter')
  await expect(window.getByText('Four.', { exact: true })).toBeVisible()

  const labels = await window.evaluate(async () => {
    const state = await (globalThis as any).lume.getState()
    const chat = state.conversations.find((item: { id: string }) => item.id === 'faro')
    return chat.messages.at(-1).traces.map((trace: { label: string }) => trace.label)
  })
  expect(labels).toEqual(['I calculated: 2+2', 'Search failed: lighthouse'])
})
