// Searching inside the open chat.
import { expect, test } from './app'

test('find counts the matches, moves among them and closes', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.getByText('Una lente raccoglie la luce')).toBeVisible()
  const question = window.locator('#msg-faro-0')
  const answer = window.locator('#msg-faro-1')
  // The ring marks the current match.
  const marked = /ring-1/

  await window.getByRole('button', { name: 'Cerca in questa chat' }).click()
  // The phone has a find field of its own, hidden here: only the visible one counts.
  const field = window.getByRole('textbox', { name: 'Cerca in questa chat' })
  const count = (text: string) => window.getByText(text, { exact: true }).filter({ visible: true })

  // Only the answer has "lampada".
  await field.fill('lampada')
  await expect(count('1 di 1')).toBeVisible()
  await expect(answer).toHaveClass(marked)

  // Both messages have "un".
  await field.fill('un')
  await expect(count('1 di 2')).toBeVisible()
  await expect(question).toHaveClass(marked)
  await window.getByRole('button', { name: 'Successivo' }).click()
  await expect(count('2 di 2')).toBeVisible()
  await expect(answer).toHaveClass(marked)
  // Past the last one it starts again.
  await field.press('Enter')
  await expect(count('1 di 2')).toBeVisible()
  await field.press('Shift+Enter')
  await expect(count('2 di 2')).toBeVisible()

  await field.fill('balena')
  await expect(count('Nessun risultato')).toBeVisible()

  await field.press('Escape')
  await expect(field).toBeHidden()
  await window.keyboard.press('ControlOrMeta+f')
  await expect(field).toBeFocused()
  await expect(field).toHaveValue('')
})
