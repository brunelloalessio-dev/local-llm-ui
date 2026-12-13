// The chat screen in English.
import { expect, test } from './app'

test.use({ extra: { language: 'en' } })

test('the chat speaks English: toolbar, answer, find and the empty chat', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.getByText('Una lente raccoglie la luce')).toBeVisible()
  await expect(window.getByRole('button', { name: 'Edit', exact: true })).toBeVisible()
  for (const name of ['Copy', 'Retry', 'Shorter', 'Simpler', 'Translate', 'More']) {
    await expect(window.getByRole('button', { name, exact: true })).toBeVisible()
  }
  await window.getByRole('button', { name: 'More', exact: true }).click()
  await expect(window.getByRole('menuitem', { name: 'Read aloud', exact: true })).toBeVisible()
  await window.getByRole('menuitem', { name: 'Share and export' }).click()
  for (const name of ['Share', 'Export .md', 'Export the chat (.md)', 'Export the chat (.pdf)']) {
    await expect(window.getByRole('menuitem', { name, exact: true })).toBeVisible()
  }
  await window.keyboard.press('Escape')

  await window.getByRole('button', { name: 'Find in this chat' }).click()
  await expect(window.getByRole('textbox', { name: 'Find in this chat' })).toBeVisible()
  await window.getByRole('button', { name: 'Close find' }).filter({ visible: true }).click()

  ollama.replies.push('Uno specchio gira intorno alla lampada.')
  await window.getByRole('button', { name: 'Retry', exact: true }).click()
  await expect(window.getByText('2 of 2')).toBeVisible()

  // The line that waits for the first word is written by the app in Italian: here it is translated.
  ollama.hold('')
  await window.locator('#messaggio').fill('Ancora')
  await window.locator('#messaggio').press('Enter')
  await expect(window.getByRole('status').filter({ hasText: /Thinking…|Writing…/ })).toBeVisible()
  await window.getByRole('button', { name: 'Stop', exact: true }).click()

  await window.getByRole('button', { name: 'New chat' }).filter({ visible: true }).first().click()
  await expect(window.getByRole('heading', { name: 'What would you like to know?' })).toBeVisible()
  // The title of an empty chat is saved in Italian and shown in the language of the screen.
  await expect(window.getByText('Nuova chat', { exact: true })).toHaveCount(0)
  await expect(window.getByText('The model runs on your computer.')).toBeVisible()
  await expect(window.getByRole('button', { name: 'Tell me in two sentences what you can do' })).toBeVisible()
})
