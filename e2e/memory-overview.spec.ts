// «What Fioca knows about you»: every remembered line of every project, corrected, removed, or all removed.
import { expect, test } from './app'

test.use({
  extra: {
    settings: {
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: 'Vive a Roma\nHa due gatti' },
        { id: 'lavoro', nome: 'Lavoro', nota: 'Fa il commercialista' }
      ]
    }
  }
})

test('a line is corrected or removed, and «Remove all» asks first', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Impostazioni' }).click()
  const sheet = window.locator('form.sheet-panel')
  await sheet.getByRole('navigation').getByRole('button', { name: 'Memoria', exact: true }).click()
  await expect(sheet.getByText('Fa il commercialista')).toBeVisible()
  await expect(sheet.getByRole('heading', { name: 'Lavoro' })).toBeVisible()

  await sheet.getByRole('button', { name: 'Correggi' }).first().click()
  await sheet.getByRole('textbox', { name: 'Correggi' }).fill('Vive a Milano')
  await sheet.getByRole('button', { name: 'Fatto' }).click()
  await expect(sheet.getByText('Vive a Milano', { exact: true })).toBeVisible()
  await sheet.getByRole('button', { name: 'Togli', exact: true }).nth(1).click()
  await expect(sheet.getByText('Ha due gatti', { exact: true })).toHaveCount(0)

  window.once('dialog', (dialog) => void dialog.dismiss())
  await sheet.getByRole('button', { name: 'Togli tutto' }).click()
  await expect(sheet.getByText('Fa il commercialista')).toBeVisible()
  window.once('dialog', (dialog) => void dialog.accept())
  await sheet.getByRole('button', { name: 'Togli tutto' }).click()
  await expect(sheet.getByText('Fioca non ricorda ancora niente di te.')).toBeVisible()
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(sheet).toBeHidden()
})
