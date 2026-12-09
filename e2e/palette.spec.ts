// The quick jump (⌘K / Ctrl+K): reach a chat or a command from the keyboard.
import { expect, test } from './app'

const OTHER_TITLE = 'Il bagno'

test.use({
  extra: { chats: [{ id: 'bagno', title: OTHER_TITLE, question: 'Quando viene l’idraulico?', daysAgo: 1 }] }
})

test('the shortcut opens the palette, filters, opens a chat on its words and closes with Escape', async ({ fioca }) => {
  const { window } = fioca
  const dialog = window.getByRole('dialog', { name: 'Salta a una chat o a un comando' })
  const field = dialog.getByRole('combobox', { name: 'Cerca una chat o un comando' })

  // The window needs the focus before it hears a key.
  await window.getByText('Come funziona un faro?').click()
  await window.keyboard.press('ControlOrMeta+k')
  await expect(field).toBeFocused()
  await expect(dialog.getByRole('option', { name: 'Nuova chat' })).toBeVisible()

  // A word that is only inside a message finds that chat, and opening it searches for the word.
  await field.fill('idraulico')
  await field.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(window.getByRole('textbox', { name: 'Cerca in questa chat' })).toHaveValue('idraulico')

  // A command, and Escape.
  await window.keyboard.press('ControlOrMeta+k')
  await field.fill('imposta')
  await expect(dialog.getByRole('option')).toHaveCount(1)
  await field.press('Escape')
  await expect(dialog).toBeHidden()

  await window.keyboard.press('ControlOrMeta+k')
  await field.fill('mongolfiera')
  await expect(dialog.getByText('Niente con queste parole.')).toBeVisible()
  // The same shortcut closes it.
  await window.keyboard.press('ControlOrMeta+k')
  await expect(dialog).toBeHidden()
})
