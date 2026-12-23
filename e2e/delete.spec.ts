// Deleting a chat from the list, and taking it back with "Annulla".
import { expect, SEEDED_TITLE, test } from './app'

test('a deleted chat comes back with undo, open as before', async ({ fioca }) => {
  const { window } = fioca
  const list = window.getByRole('navigation', { name: 'Conversazioni' })
  const answer = window.getByText('Una lente raccoglie la luce')
  await expect(answer).toBeVisible()

  await list.getByRole('button', { name: 'Azioni conversazione' }).click()
  await window.getByRole('menuitem', { name: 'Elimina' }).click()

  await expect(window.getByRole('status').filter({ hasText: 'Chat eliminata' })).toBeVisible()
  await expect(list.getByText(SEEDED_TITLE)).toBeHidden()
  await expect(answer).toBeHidden()

  await window.getByRole('button', { name: 'Annulla' }).click()

  await expect(list.getByText(SEEDED_TITLE)).toBeVisible()
  await expect(answer).toBeVisible()
  await expect(window.getByText('Chat eliminata')).toBeHidden()
})

test.describe('in English', () => {
  test.use({ extra: { language: 'en' } })

  test('the bar after a deletion speaks English too', async ({ fioca }) => {
    const { window } = fioca
    const list = window.getByRole('navigation').filter({ hasText: SEEDED_TITLE })
    await list.getByRole('button', { name: 'Chat actions' }).click()
    await window.getByRole('menuitem', { name: 'Delete' }).click()
    const bar = window.getByRole('status').filter({ hasText: 'Chat deleted' })
    await expect(bar).toBeVisible()
    await bar.getByRole('button', { name: 'Undo' }).click()
    await expect(window.getByText('Una lente raccoglie la luce')).toBeVisible()
  })
})
