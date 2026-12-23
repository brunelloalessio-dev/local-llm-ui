// The quick jump (⌘K / Ctrl+K): reach a chat or a command from the keyboard.
import { expect, test } from './app'

const OTHER_TITLE = 'Il bagno'

test.use({
  extra: { chats: [{ id: 'bagno', title: OTHER_TITLE, question: 'Quando viene l’idraulico?', daysAgo: 1 }] }
})

test('the shortcut opens the palette, filters, opens a chat on its words and closes with Escape', async ({ fioca }) => {
  const { window } = fioca
  const dialog = window.getByRole('dialog', { name: 'Salta a una chat o a un comando' })
  const field = dialog.getByRole('combobox', { name: 'Cerca in tutta Fioca' })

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

  // An entry of the sidebar that is in its menu.
  await window.keyboard.press('ControlOrMeta+k')
  await field.fill('questa sett')
  await field.press('Enter')
  await expect(window.getByRole('dialog', { name: 'Questa settimana' })).toBeVisible()
  await window.keyboard.press('Escape')

  await window.keyboard.press('ControlOrMeta+k')
  await field.fill('mongolfiera')
  await expect(dialog.getByText('Niente con queste parole.')).toBeVisible()
  // The same shortcut closes it.
  await window.keyboard.press('ControlOrMeta+k')
  await expect(dialog).toBeHidden()
})

test('it finds a thing of a list and a kept table, and opens each where it is', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window.getByRole('button', { name: 'Liste', exact: true }).click()
  await window.getByRole('textbox', { name: 'Cosa aggiungere' }).fill('Caffè macinato')
  await window.getByRole('textbox', { name: 'Cosa aggiungere' }).press('Enter')
  await expect(window.getByText('Caffè macinato')).toBeVisible()
  await window.keyboard.press('Escape')
  ollama.replies.push('| Albergo | Euro |\n| --- | --- |\n| Aurora | 80 |\n| Belvedere | 95 |')
  await window.locator('#messaggio').fill('Alberghi?')
  await window.getByRole('button', { name: 'Invia' }).click()
  await window.locator('.table-frame').last().getByRole('button', { name: 'Tieni' }).click()
  await expect(window.getByRole('button', { name: 'Tenuta' })).toBeVisible()

  const field = window.getByRole('combobox', { name: 'Cerca in tutta Fioca' })
  await window.keyboard.press('ControlOrMeta+k')
  await field.fill('caffe')
  await field.press('Enter')
  await expect(window.getByRole('dialog', { name: 'Le mie liste' }).getByText('Caffè macinato')).toBeVisible()
  await window.keyboard.press('Escape')

  await window.keyboard.press('ControlOrMeta+k')
  await field.fill('faro')
  const things = window.getByRole('group', { name: 'Le tue cose' })
  await things.getByRole('option').click()
  await expect(window.getByRole('dialog', { name: 'Il faro' }).getByText('Belvedere')).toBeVisible()
})
