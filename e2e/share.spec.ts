// Sharing the whole chat and one answer.
import { expect, test } from './app'

test('without a share sheet the chat and the answer are copied', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.getByText('Una lente raccoglie la luce')).toBeVisible()
  // ! No share sheet and a clipboard of our own: the one of the computer stays untouched.
  await window.evaluate(() => {
    const copied: string[] = []
    Object.assign(globalThis, { copied })
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => void copied.push(text) },
      configurable: true
    })
    Object.defineProperty(globalThis, 'isSecureContext', { value: true, configurable: true })
  })
  const copied = () => window.evaluate(() => (globalThis as unknown as { copied: string[] }).copied.at(-1))

  await window.getByRole('button', { name: 'Condividi la chat' }).click()
  await expect(window.getByText('Chat copiata.')).toBeVisible()
  expect(await copied()).toBe(
    '# Il faro\n\n**Tu**\n\nCome funziona un faro?\n\n**Fioca**\n\nUna lente raccoglie la luce della lampada in un fascio.'
  )
  await expect(window.getByText('Chat copiata.')).toBeHidden()

  const answer = window.locator('#msg-faro-1')
  await answer.getByRole('button', { name: 'Condividi' }).click()
  await expect(answer.getByRole('button', { name: 'Copiato' })).toBeVisible()
  expect(await copied()).toBe('Una lente raccoglie la luce della lampada in un fascio.')
})
