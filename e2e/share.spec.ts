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

  await window.getByRole('button', { name: 'Altre azioni' }).click()
  await window.getByRole('menuitem', { name: 'Condividi la chat' }).click()
  await expect(window.getByText('Chat copiata.')).toBeVisible()
  expect(await copied()).toBe(
    '# Il faro\n\n**Tu**\n\nCome funziona un faro?\n\n**Fioca**\n\nUna lente raccoglie la luce della lampada in un fascio.'
  )
  await expect(window.getByText('Chat copiata.')).toBeHidden()

  const answer = window.locator('#msg-faro-1')
  await answer.getByRole('button', { name: 'Altro' }).click()
  await answer.getByRole('menuitem', { name: 'Condividi ed esporta' }).click()
  await answer.getByRole('menuitem', { name: 'Condividi', exact: true }).click()
  await expect(answer.getByRole('button', { name: 'Copiato' })).toBeVisible()
  expect(await copied()).toBe('Una lente raccoglie la luce della lampada in un fascio.')
})

test('a table of an answer is copied as cells', async ({ fioca }) => {
  const { window, ollama } = fioca
  const box = window.locator('#messaggio')
  await expect(box).toBeEnabled()
  ollama.replies.push('| Mese | Spesa |\n| --- | --- |\n| Marzo | 12 |')
  // ! The copy is caught before it reaches the clipboard of the computer, which stays untouched.
  await window.evaluate(() => {
    document.execCommand = () => {
      const data = new DataTransfer()
      document.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, cancelable: true }))
      Object.assign(globalThis, { copiedTable: [data.getData('text/plain'), data.getData('text/html')] })
      return true
    }
  })
  await box.fill('Fammi una tabella')
  await box.press('Enter')

  const frame = window.locator('.table-frame')
  await frame.getByRole('button', { name: 'Copia' }).click()
  await expect(frame.getByRole('button', { name: 'Copiato' })).toBeVisible()
  const [text, html] = await window.evaluate(() => (globalThis as unknown as { copiedTable: string[] }).copiedTable)
  expect(text).toBe('Mese\tSpesa\nMarzo\t12')
  expect(html).toContain('<td>Marzo</td>')
})
