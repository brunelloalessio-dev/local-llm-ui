// The warning above the message box when Web is on and the message is about appointments.
import { expect, test } from './app'

const WARNING = 'Con Web acceso non leggo il Calendario. Spegnilo per questa domanda.'

test.use({ extra: { calendar: true } })

test('it shows only for a message about appointments, and «Spegni Web» turns Web off', async ({ fioca }) => {
  const { window } = fioca
  const box = window.locator('#messaggio')
  await expect(box).toBeVisible()

  await box.fill('Scrivimi una poesia sul mare')
  await expect(window.getByText(WARNING)).toBeHidden()

  await box.fill('cosa ho domani in agenda?')
  await expect(window.getByText(WARNING)).toBeVisible()
  await window.getByRole('button', { name: 'Spegni Web' }).click()
  await expect(window.getByText(WARNING)).toBeHidden()
  await expect(box).toHaveValue('cosa ho domani in agenda?')
})

test('«Va bene così» keeps it quiet for that chat', async ({ fioca }) => {
  const { window } = fioca
  const box = window.locator('#messaggio')
  await box.fill('ho un appuntamento domani?')
  await window.getByRole('button', { name: 'Va bene così' }).click()
  await expect(window.getByText(WARNING)).toBeHidden()
  await box.fill('e il calendario di venerdì?')
  await expect(window.getByText(WARNING)).toBeHidden()
})
