// The warning before an automatic deletion, in English.
import { expect, test } from './app'

test.use({
  extra: {
    language: 'en',
    retentionDays: 30,
    chats: [{ id: 'conto', title: 'Il vecchio conto', question: 'Quanto fa 2 più 2?', daysAgo: 28 }]
  }
})

test('the notice and the list of the expiring chats speak English', async ({ fioca }) => {
  const { window } = fioca
  const notice = window.getByRole('region', { name: 'Chats about to be deleted' })
  await expect(notice).toContainText('1 chat will be deleted')
  await notice.getByRole('button', { name: 'See which' }).click()
  const sheet = window.getByRole('dialog', { name: 'Expiring chats' })
  await sheet.getByRole('button', { name: 'Pin Il vecchio conto' }).click()
  await expect(sheet).toContainText('No chat is about to be deleted.')
})
