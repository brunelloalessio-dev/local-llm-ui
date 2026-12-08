// A project in English: created, then opened again to be deleted.
import { expect, test } from './app'

test.use({ extra: { language: 'en' } })

test('the sheet of a project is in English', async ({ fioca }) => {
  const { window } = fioca
  const sheet = window.getByRole('dialog')
  await window.getByRole('button', { name: 'New project' }).click()
  await expect(sheet.getByText('They apply to every chat in the folder.')).toBeVisible()
  await expect(sheet.getByRole('textbox', { name: 'Things to remember' })).toBeVisible()
  await sheet.getByRole('textbox', { name: 'Name' }).fill('Home')
  await sheet.getByRole('button', { name: 'Create' }).click()

  await window.getByRole('button', { name: 'Actions for project Home' }).click()
  await window.getByRole('menuitem', { name: 'Instructions' }).click()
  await expect(sheet.getByRole('heading', { name: 'Project instructions' })).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Open the things to remember as a file' })).toBeVisible()
  window.once('dialog', (dialog) => {
    expect(dialog.message()).toContain('Delete the project “Home”?')
    void dialog.accept()
  })
  await sheet.getByRole('button', { name: 'Delete project' }).click()
  await expect(sheet).toBeHidden()
})
