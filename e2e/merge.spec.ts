// Adding a chat at the end of another from the list.
import { expect, SEEDED_TITLE, test } from './app'

test.use({ extra: { chats: [{ id: 'pane', title: 'Il pane', question: 'Quanta acqua?', daysAgo: 1 }] } })

test('a chat added here moves its messages and goes to the bin', async ({ fioca }) => {
  const { window } = fioca
  const row = window.getByRole('listitem').filter({ hasText: SEEDED_TITLE })
  await row.getByRole('button', { name: 'Azioni conversazione' }).click()
  await window.getByRole('menuitem', { name: 'Aggiungi qui una chat' }).click()
  await window.getByRole('menuitem', { name: 'Il pane' }).click()
  await expect(window.getByText('Quanta acqua?')).toBeVisible()
  await expect(window.getByText('Come funziona un faro?')).toBeVisible()
  await expect(window.getByRole('listitem').filter({ hasText: 'Il pane' })).toHaveCount(0)
  await expect(window.getByRole('button', { name: 'Cestino (1)' })).toBeVisible()
})
