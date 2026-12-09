// The warning above the message box when Web is on and the message is about reminders.
import { expect, test } from './app'

const WARNING = 'Con Web acceso non leggo i promemoria. Spegnilo per questa domanda.'

test.use({ extra: { reminders: true } })

test('it shows only for a message about reminders, and «Spegni Web» turns Web off', async ({ fioca }) => {
  const { window } = fioca
  const box = window.locator('#messaggio')
  await expect(box).toBeVisible()

  await box.fill('Scrivimi una poesia sul mare')
  await expect(window.getByText(WARNING)).toBeHidden()

  await box.fill('quali promemoria ho oggi?')
  await expect(window.getByText(WARNING)).toBeVisible()
  await window.getByRole('button', { name: 'Spegni Web' }).click()
  await expect(window.getByText(WARNING)).toBeHidden()
})
