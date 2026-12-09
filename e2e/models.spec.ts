// Managing the models from the Settings: the list with sizes, and deleting one after asking.
import { expect, test } from './app'

test('the models are listed with their size and one is deleted after asking', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Impostazioni' }).click()
  const sheet = window.locator('form.sheet-panel')
  await sheet.getByRole('navigation').getByRole('button', { name: 'Modello', exact: true }).click()
  await expect(sheet.getByText('Modelli su questo computer')).toBeVisible()
  await expect(sheet.getByText('8,1 GB', { exact: true })).toBeVisible()
  await expect(sheet.getByText('2,9 GB', { exact: true })).toBeVisible()
  // The model for new chats says "in uso" and has no delete button: only the other one can go.
  await sheet.getByRole('listitem').filter({ hasText: 'finto:1b' }).getByRole('button', { name: 'Usa' }).click()
  await expect(sheet.getByText('in uso')).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Elimina' })).toHaveCount(1)
  await sheet.getByRole('button', { name: 'Elimina' }).click()
  await sheet.getByRole('button', { name: 'No', exact: true }).click()
  await expect(sheet.getByText('2,9 GB', { exact: true })).toBeVisible()
  await sheet.getByRole('button', { name: 'Elimina' }).click()
  await sheet.getByRole('button', { name: 'Sì' }).click()
  await expect(sheet.getByText('2,9 GB', { exact: true })).toHaveCount(0)
})
