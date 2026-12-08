// The automations in English: the list, a ready-made one and the form of a new one.
import { expect, test } from './app'

test.use({ extra: { language: 'en' } })

test('the sheet of the automations is in English', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Automations' }).click()
  const sheet = window.getByRole('dialog')
  await expect(sheet.getByText('They run while the computer is on and Fioca is open.')).toBeVisible()
  // The digest is saved with an Italian name and shown in English.
  await expect(sheet.getByRole('button', { name: /Morning digest Off/ })).toBeVisible()

  await sheet.getByRole('button', { name: 'Switch on “My week”' }).click()
  await expect(sheet.getByRole('button', { name: /07:00 My week .* · every Monday/ })).toBeVisible()

  await sheet.getByRole('button', { name: 'Light a new one' }).click()
  await sheet.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(sheet.getByText('It needs a name, the request')).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Sunday' })).toBeVisible()
  await expect(sheet.getByRole('button', { name: /^Kind of answer: Chat/ })).toBeVisible()
  await expect(sheet.getByRole('checkbox', { name: 'Search the web' })).toBeChecked()
  await expect(sheet.getByRole('button', { name: 'Save and try' })).toBeVisible()
})
