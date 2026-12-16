// The first start: the story of the name, the two questions, then the checklist.
import { expect, test } from './app'

test.use({ extra: { firstStart: true } })

test('the name is explained, the two questions are answered, then the checklist opens', async ({ fioca }) => {
  const { window } = fioca
  // The first screen asks nothing: it says what the name means.
  const name = window.getByRole('dialog', { name: 'Perché Fioca' })
  await expect(name.getByText('Una luce fioca è meglio del buio.')).toBeVisible()
  await expect(name.getByRole('radio')).toHaveCount(0)
  await name.getByRole('button', { name: 'Avanti' }).click()
  const days = window.getByRole('dialog', { name: 'Quanto restano le chat?' })
  await days.getByRole('radio').nth(1).click()
  await days.getByRole('button', { name: 'Avanti' }).click()
  const questions = window.getByRole('dialog', { name: 'Chi può entrare?' })
  // ! The answer already marked keeps the test copy off the home network: it is not changed.
  await expect(questions.getByRole('radio', { name: /Nessuno/ })).toBeChecked()
  await questions.getByRole('button', { name: 'Inizia' }).click()

  const checklist = window.getByRole('dialog', { name: 'Prepariamo Fioca' })
  await expect(checklist).toBeVisible()
  await checklist.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(checklist).toBeHidden()

  await window.getByRole('button', { name: 'Impostazioni' }).click()
  const settings = window.locator('form.sheet-panel')
  await settings.getByRole('navigation').getByRole('button', { name: 'Dati' }).click()
  await expect(settings.getByRole('spinbutton', { name: 'Per quanti giorni tenere le chat' })).toHaveValue('30')
})
