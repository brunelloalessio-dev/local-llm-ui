// The library of prompts: saved in a sheet, found with «/» in the message box and from the quick jump.
import type { Page } from '@playwright/test'
import { expect, test } from './app'

/** @param window Window of the app. @returns the message box */
const box = (window: Page) => window.locator('#messaggio')

test('a prompt is saved, found with a slash, used, changed and deleted', async ({ fioca }) => {
  const { window } = fioca

  await window.getByRole('button', { name: 'I miei prompt' }).click()
  const sheet = window.getByRole('dialog')
  await sheet.getByRole('button', { name: /Nuovo prompt/ }).click()
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(sheet.getByText('Serve il testo.')).toBeVisible()
  await sheet.getByRole('textbox', { name: 'Nome' }).fill('Riassunto breve')
  await sheet.getByRole('textbox', { name: 'Testo' }).fill('Riassumi in 5 punti il testo che segue.')
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(sheet.getByText('Riassunto breve')).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(sheet).toBeHidden()

  // A slash opens the list over the box; the arrows and Enter pick without sending.
  await box(window).fill('/ri')
  const option = window.getByRole('option', { name: /Riassunto breve/ })
  await expect(option).toBeVisible()
  await box(window).press('Enter')
  await expect(box(window)).toHaveValue('Riassumi in 5 punti il testo che segue.')
  await expect(option).toBeHidden()

  // Escape closes the list and leaves the slash alone.
  await box(window).fill('/zz')
  await expect(window.getByText('Nessun prompt con queste parole.')).toBeVisible()
  await box(window).press('Escape')
  await expect(window.getByText('Nessun prompt con queste parole.')).toBeHidden()
  await expect(box(window)).toHaveValue('/zz')

  // The quick jump lists it once something is typed.
  await box(window).fill('')
  await window.getByText('Come funziona un faro?').click()
  await window.keyboard.press('ControlOrMeta+k')
  const field = window.getByRole('combobox', { name: 'Cerca una chat o un comando' })
  await field.fill('riassunto')
  await field.press('Enter')
  await expect(box(window)).toHaveValue('Riassumi in 5 punti il testo che segue.')

  // Changed and deleted from the sheet.
  await window.getByRole('button', { name: 'I miei prompt' }).click()
  await sheet.getByRole('button', { name: 'Modifica' }).click()
  await sheet.getByRole('textbox', { name: 'Nome' }).fill('Sintesi')
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(sheet.getByText('Sintesi')).toBeVisible()
  await sheet.getByRole('button', { name: 'Modifica' }).click()
  window.once('dialog', (dialog) => void dialog.accept())
  await sheet.getByRole('button', { name: 'Elimina' }).click()
  await expect(sheet.getByText('Nessun prompt, per ora.')).toBeVisible()
})
