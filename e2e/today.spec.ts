// «Today» under a new chat: what an automation wrote today, one click away.
import { expect, test } from './app'

test.use({
  extra: {
    chats: [
      {
        id: 'run',
        title: 'Notizie a pranzo',
        question: 'Le notizie di oggi',
        daysAgo: 0,
        fields: { automatic: true, automationId: 'digest' }
      }
    ]
  }
})

test('a new chat lists what the automations wrote today and opens it', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Nuova chat' }).first().click()
  const today = window.getByRole('region', { name: 'Oggi' })
  await expect(today).toBeVisible()
  // The welcome comes in with an animation: the picture waits for it.
  await window.waitForTimeout(3000)
  await window.screenshot({ path: process.env.FIOCA_SHOT ?? 'test-results/today.png' })
  await today.getByRole('button', { name: 'Notizie a pranzo' }).click()
  await expect(window.getByText('Va bene.')).toBeVisible()
})
