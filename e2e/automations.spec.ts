// The automations: a new candle, a ready-made one, trying, changing and deleting.
import type { Page } from '@playwright/test'
import { expect, test } from './app'
import { FAKE_MODEL, FAKE_REPLY } from './fakeOllama'

/**
 * Opens the sheet of the automations from the sidebar.
 *
 * @param window Window of the app.
 * @returns the sheet, whatever its title
 */
async function openAutomations(window: Page) {
  await window.getByRole('button', { name: 'Automazioni' }).click()
  const sheet = window.getByRole('dialog')
  await expect(sheet).toBeVisible()
  return sheet
}

test('an automation is written, saved, switched off and deleted', async ({ fioca }) => {
  const { window } = fioca
  const sheet = await openAutomations(window)
  // The ready-made ones stay folded away until asked for.
  await expect(sheet.getByRole('button', { name: /Notizie a pranzo/ })).toHaveCount(0)
  await sheet.getByRole('button', { name: /^Aggiungine una pronta/ }).click()
  await expect(sheet.getByRole('button', { name: /Digest del mattino Spenta/ })).toBeVisible()
  await sheet.getByRole('button', { name: 'Accendine una nuova' }).click()

  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(sheet.getByText('Servono un nome, la richiesta')).toBeVisible()
  await sheet.getByRole('textbox', { name: 'Nome' }).fill('Il tempo')
  await expect(sheet.getByText('Servono un nome, la richiesta')).toBeHidden()
  await sheet.getByRole('textbox', { name: 'Cosa deve chiedere' }).fill('Che tempo fa?')
  await sheet.getByLabel('A che ora').fill('08:15')
  await sheet.getByRole('button', { name: 'domenica' }).click()
  await sheet.getByRole('button', { name: /^Tipo di risposta/ }).click()
  await window.getByRole('menuitemradio', { name: 'Recap' }).click()
  await sheet.getByRole('checkbox', { name: 'Cerca in rete' }).uncheck()
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()

  const open = sheet.getByRole('button', { name: /08:15 Il tempo/ })
  await expect(open).toBeVisible()
  await sheet.getByRole('button', { name: 'Spegni «Il tempo»' }).click()
  await expect(open).toContainText('Spenta')

  await open.click()
  await expect(sheet.getByRole('button', { name: /^Tipo di risposta: Recap/ })).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'domenica' })).toHaveAttribute('aria-pressed', 'false')
  await expect(sheet.getByRole('checkbox', { name: 'Cerca in rete' })).not.toBeChecked()
  await expect(sheet.getByRole('button', { name: 'Prova ora' })).toBeVisible()
  window.once('dialog', (dialog) => void dialog.accept())
  await sheet.getByRole('button', { name: 'Elimina' }).click()
  await expect(sheet.getByRole('heading', { name: 'Automazioni' })).toBeVisible()
  await expect(open).toBeHidden()

  await window.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
})

test('a ready-made automation is changed and tried, which opens its chat', async ({ fioca }) => {
  const { window, ollama } = fioca
  // An automation asks the model of the new chats, which here has to be the fake one.
  await window.evaluate((model) => (globalThis as any).lume.saveSettings({ defaultModel: model }), FAKE_MODEL)
  await window.reload()
  const sheet = await openAutomations(window)
  await sheet.getByRole('button', { name: /^Aggiungine una pronta/ }).click()
  await sheet.getByRole('button', { name: /Notizie a pranzo Pronta/ }).click()
  await sheet.getByRole('button', { name: 'Tutte' }).click()
  await sheet.getByRole('button', { name: 'Accendi «Notizie a pranzo»' }).click()
  await expect(sheet.getByRole('button', { name: 'Spegni «Notizie a pranzo»' })).toBeVisible()

  await sheet.getByRole('button', { name: /12:30 Notizie a pranzo/ }).click()
  await sheet.getByRole('textbox', { name: 'Cosa deve chiedere' }).fill('Una notizia sola.')
  await sheet.getByRole('checkbox', { name: 'Cerca in rete' }).uncheck()
  await sheet.getByRole('button', { name: 'Salva e prova' }).click()
  await expect(sheet).toBeHidden()
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()
  // The run is sent back once to write its notebook: the request is not the last question.
  expect(ollama.questions.join('\n')).toContain('Una notizia sola.')
})

test('a monthly automation is saved on its day of the month and opens again as it was', async ({ fioca }) => {
  const { window } = fioca
  const sheet = await openAutomations(window)
  await sheet.getByRole('button', { name: 'Accendine una nuova' }).click()
  await sheet.getByRole('textbox', { name: 'Nome' }).fill('Affitto')
  await sheet.getByRole('textbox', { name: 'Cosa deve chiedere' }).fill('Ricordami l’affitto.')
  await sheet.getByRole('button', { name: 'Ogni mese' }).click()
  await expect(sheet.getByRole('button', { name: 'lunedì' })).toBeHidden()
  await sheet.getByRole('button', { name: /^Giorno del mese/ }).click()
  await window.getByRole('menuitemradio', { name: 'L’ultimo giorno lavorativo del mese' }).click()
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()

  const row = sheet.getByRole('button', { name: /12:30 Affitto/ })
  await expect(row).toContainText('l’ultimo giorno lavorativo del mese')
  await row.click()
  await expect(sheet.getByRole('button', { name: 'Ogni mese' })).toHaveAttribute('aria-pressed', 'true')
  await sheet.getByRole('button', { name: 'Ogni settimana' }).click()
  await expect(sheet.getByRole('button', { name: 'lunedì' })).toBeVisible()
})

test('all of them are stopped until a day picked on the calendar, and start again', async ({ fioca }) => {
  const { window } = fioca
  const sheet = await openAutomations(window)
  await sheet.getByRole('button', { name: 'Accendine una nuova' }).click()
  await sheet.getByRole('textbox', { name: 'Nome' }).fill('Il tempo')
  await sheet.getByRole('textbox', { name: 'Cosa deve chiedere' }).fill('Che tempo fa?')
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await sheet.getByRole('button', { name: 'Ferma fino al…' }).click()
  await sheet.getByRole('button', { name: 'Vai al mese successivo' }).click()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/pause.png` })
  await sheet.getByRole('button', { name: /^\S+ 15 / }).click()
  await expect(sheet.getByText(/15/).first()).toBeVisible()
  await sheet.getByRole('button', { name: 'Riprendi' }).click()
  await expect(sheet.getByRole('button', { name: 'Ferma fino al…' })).toBeVisible()
})
