// The warning above the message box when a page read earlier is no longer in the model's context.
import { expect, test } from './app'

const PAGE = 'Bonus mobili 2026'
const WARNING = 'Non ricordo più il testo della pagina letta prima.'

test.use({ extra: { droppedPage: PAGE } })

test('the warning shows only when the message is about the page, and reading it again hides it', async ({ fioca }) => {
  const { window } = fioca
  const box = window.locator('#messaggio')
  await expect(box).toBeVisible()

  await box.fill('Scrivimi una poesia sul mare')
  await expect(window.getByText(WARNING)).toBeHidden()

  await box.fill('cosa dice la pagina sul bonus?')
  await expect(window.getByText(WARNING)).toBeVisible()
  await window.getByRole('button', { name: 'Rileggila' }).click()
  await expect(box).toHaveValue(`Rileggi prima di rispondere: ${PAGE}. cosa dice la pagina sul bonus?`)
  await expect(window.getByText(WARNING)).toBeHidden()
})

test('«Va bene così» keeps the warning quiet for that chat', async ({ fioca }) => {
  const { window } = fioca
  const box = window.locator('#messaggio')
  await box.fill('cosa dice la pagina?')
  await expect(window.getByText(WARNING)).toBeVisible()
  await window.getByRole('button', { name: 'Va bene così' }).click()
  await expect(window.getByText(WARNING)).toBeHidden()

  await box.fill('e il sito, cosa diceva?')
  await expect(window.getByText(WARNING)).toBeHidden()
})
