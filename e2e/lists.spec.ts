// Lists to tick: the model proposes, the click adds; the list opens from the sidebar, is ticked and cleared.
import { expect, test } from './app'

test('things proposed for a list go in only with the click, and are ticked and cleared', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push({ tool: 'proponi_lista', args: { lista: 'Spesa', cose: ['latte', 'pane'] } })
  ollama.replies.push('Ti ho proposto di aggiungere latte e pane alla spesa.')
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Aggiungi latte e pane alla spesa')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText('Lista «Spesa»')).toBeVisible()

  // Nothing is on the list before the click.
  await window.getByRole('button', { name: 'Liste' }).click()
  const sheet = window.getByRole('dialog')
  await expect(sheet.getByText('Nessuna lista, per ora.', { exact: false })).toBeVisible()
  await window.keyboard.press('Escape')

  await window.getByRole('button', { name: 'Aggiungi le 2' }).click()
  await expect(window.getByText('Aggiunte a «Spesa».')).toBeVisible()
  await window.getByRole('button', { name: 'Liste' }).click()
  await expect(sheet.getByRole('tab', { name: /Spesa/ })).toHaveAttribute('aria-selected', 'true')
  // The tick shows once the computer has saved it.
  await sheet.getByRole('checkbox', { name: 'latte' }).click()
  await expect(sheet.getByRole('checkbox', { name: 'latte' })).toBeChecked()
  await sheet.getByRole('textbox', { name: 'Cosa aggiungere' }).fill('uova')
  await sheet.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await expect(sheet.getByRole('checkbox', { name: 'uova' })).toBeVisible()
  await sheet.getByRole('button', { name: 'Togli le spuntate' }).click()
  await expect(sheet.getByRole('checkbox', { name: 'latte' })).toHaveCount(0)
  await expect(sheet.getByRole('checkbox', { name: 'pane' })).not.toBeChecked()
})
