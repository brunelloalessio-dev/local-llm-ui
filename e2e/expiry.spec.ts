// The notice above the chat before an automatic deletion, and the sheet with the chats about to go.
import { expect, test } from './app'

const OLD_TITLE = 'Il vecchio conto'

test.use({
  extra: {
    retentionDays: 30,
    chats: [{ id: 'conto', title: OLD_TITLE, question: 'Quanto fa 2 più 2?', daysAgo: 28 }]
  }
})

test('the expiring chats are listed, pinned from the list, and the notice goes', async ({ fioca }) => {
  const { window } = fioca
  const notice = window.getByRole('region', { name: 'Chat che si cancellano' })
  await expect(notice).toContainText('1 chat si cancella')

  await notice.getByRole('button', { name: 'Guarda quali' }).click()
  const sheet = window.getByRole('dialog', { name: 'Chat in scadenza' })
  await sheet.getByRole('button', { name: `Fissa in cima ${OLD_TITLE}` }).click()
  await expect(sheet).toContainText('Nessuna chat sta per essere cancellata.')
  await sheet.getByRole('button', { name: 'Chiudi' }).click()
  await expect(notice).toBeHidden()
})

test('a chat opens from the list of the expiring ones, and the notice can be dismissed', async ({ fioca }) => {
  const { window } = fioca
  const notice = window.getByRole('region', { name: 'Chat che si cancellano' })

  await notice.getByRole('button', { name: 'Guarda quali' }).click()
  await window.getByRole('dialog').getByRole('button', { name: OLD_TITLE, exact: false }).first().click()
  await expect(window.getByRole('dialog')).toBeHidden()
  await expect(window.getByText('Quanto fa 2 più 2?')).toBeVisible()

  await notice.getByRole('button', { name: 'Va bene' }).click()
  await expect(notice).toBeHidden()
})
