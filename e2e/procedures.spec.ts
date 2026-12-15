// Procedures in the library: written in the sheet, chosen with «/», sent with the next message,
// shown under it, and put back when the message is edited.
import type { Page } from '@playwright/test'
import { expect, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

/** @param window Window of the app. @returns the message box */
const box = (window: Page) => window.locator('#messaggio')

/**
 * Saves a procedure from the sheet.
 *
 * @param window Window of the app.
 */
async function saveProcedure(window: Page) {
  await window.getByRole('button', { name: 'Le mie istruzioni' }).click()
  const sheet = window.getByRole('dialog')
  await sheet.getByRole('button', { name: /Nuova procedura/ }).click()
  // A new procedure opens with the box ticked.
  await expect(sheet.getByRole('checkbox', { name: 'È una procedura' })).toBeChecked()
  await sheet.getByRole('textbox', { name: 'Nome' }).fill('Chiusura del mese')
  await sheet.getByRole('textbox', { name: 'A cosa serve' }).fill('Prepara il riepilogo del mese')
  await sheet.getByRole('textbox', { name: 'Testo' }).fill('1. Leggi i documenti.\n2. Elenca le scadenze.')
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(sheet.getByText('Prepara il riepilogo del mese')).toBeVisible()
  await window.keyboard.press('Escape')
}

test('a procedure is chosen with a slash and goes to the model with the next message', async ({ fioca }) => {
  const { window, ollama } = fioca
  await saveProcedure(window)

  await window.getByText('Come funziona un faro?').click()
  await box(window).fill('/chiu')
  await expect(window.getByRole('option', { name: /Chiusura del mese/ })).toContainText('procedura')
  await box(window).press('Enter')
  // The slash is gone, the box is empty and the procedure sits above it.
  await expect(box(window)).toHaveValue('')
  await expect(window.getByText('Procedura: Chiusura del mese')).toBeVisible()

  await box(window).fill('Ecco i conti di novembre')
  await box(window).press('Enter')
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()
  // The model got the steps after the words of the user; the chat shows only the name.
  expect(ollama.questions.at(-1)).toContain('Ecco i conti di novembre')
  expect(ollama.questions.at(-1)).toContain('2. Elenca le scadenze.')
  await expect(window.locator('[data-bolla]').last()).toContainText('Procedura: Chiusura del mese')
  await expect(window.locator('[data-bolla]').last()).not.toContainText('Elenca le scadenze')
  // Sent: the chip over the box is gone, and the next message goes without it.
  await expect(window.getByRole('button', { name: 'Togli la procedura' })).toBeHidden()
})

test('editing the message puts the procedure back, and the cross takes it off', async ({ fioca }) => {
  const { window } = fioca
  await saveProcedure(window)

  await window.getByText('Come funziona un faro?').click()
  await box(window).fill('/chiu')
  await box(window).press('Enter')
  await box(window).fill('Conti')
  await box(window).press('Enter')
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()

  await window.getByRole('button', { name: 'Modifica', exact: true }).click()
  await expect(box(window)).toHaveValue('Conti')
  await expect(window.getByText('Procedura: Chiusura del mese').first()).toBeVisible()
  await window.getByRole('button', { name: 'Togli la procedura' }).click()
  await expect(window.getByRole('button', { name: 'Togli la procedura' })).toBeHidden()
})

test('the sheet of a project opens with a procedure saved, and offers it', async ({ fioca }) => {
  const { window } = fioca
  await saveProcedure(window)
  await window.getByRole('button', { name: 'Nuovo progetto' }).click()
  const sheet = window.getByRole('dialog')
  await expect(sheet.getByRole('button', { name: /^Procedura di partenza/ })).toBeVisible()
})
