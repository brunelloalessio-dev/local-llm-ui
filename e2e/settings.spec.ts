// The Settings: the five tabs, saving, cancelling and putting a copy back.
import type { Page } from '@playwright/test'
import { expect, SEEDED_TITLE, test } from './app'

/**
 * Opens the Settings from the bottom of the sidebar.
 *
 * @param window Window of the app.
 * @returns the sheet and how to move between its tabs
 */
async function openSettings(window: Page) {
  await window.getByRole('button', { name: 'Impostazioni' }).click()
  const sheet = window.locator('form.sheet-panel')
  await expect(sheet).toBeVisible()
  const tab = (name: string) => sheet.getByRole('navigation').getByRole('button', { name, exact: true }).click()
  return { sheet, tab }
}

test('what is changed in the tabs is kept only after saving', async ({ fioca }) => {
  const { window } = fioca
  let { sheet, tab } = await openSettings(window)
  await sheet.getByRole('switch', { name: /Ragiona prima/ }).click()
  const reasons = await sheet.getByRole('switch', { name: /Ragiona prima/ }).isChecked()
  await sheet.getByRole('switch', { name: /Digest del mattino/ }).click()
  await sheet.getByLabel('Ora del digest').fill('06:45')
  await tab('Modello')
  await sheet.getByRole('spinbutton', { name: 'Risultati per ricerca web' }).fill('5')
  await tab('Memoria')
  await sheet.getByRole('textbox', { name: /Cose da ricordare/ }).fill('Abito al faro.')
  await expect(sheet.getByText('14 / 20000')).toBeVisible()
  await tab('Dati')
  await sheet.getByRole('spinbutton', { name: 'Per quanti giorni tenere le chat' }).fill('90')
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(sheet).toBeHidden()

  // Reloading shows what was saved, not what was left on screen.
  await window.reload()
  ;({ sheet, tab } = await openSettings(window))
  await expect(sheet.getByRole('switch', { name: /Ragiona prima/ })).toBeChecked({ checked: reasons })
  await expect(sheet.getByLabel('Ora del digest')).toHaveValue('06:45')
  await tab('Modello')
  await expect(sheet.getByRole('spinbutton', { name: 'Risultati per ricerca web' })).toHaveValue('5')
  await tab('Memoria')
  await expect(sheet.getByRole('textbox', { name: /Cose da ricordare/ })).toHaveValue('Abito al faro.')
  await tab('Dati')
  await expect(sheet.getByRole('spinbutton', { name: 'Per quanti giorni tenere le chat' })).toHaveValue('90')

  await sheet.getByRole('spinbutton', { name: 'Per quanti giorni tenere le chat' }).fill('7')
  await sheet.getByRole('button', { name: 'Chiudi', exact: true }).click()
  // Typed and not saved: closing asks, and «Scarta» forgets it.
  await window.getByRole('button', { name: 'Scarta', exact: true }).click()
  await expect(sheet).toBeHidden()
  ;({ sheet, tab } = await openSettings(window))
  await tab('Dati')
  await expect(sheet.getByRole('spinbutton', { name: 'Per quanti giorni tenere le chat' })).toHaveValue('90')
  await sheet.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(sheet).toBeHidden()
})

test('a switch is saved at once, even if the sheet is closed without «Salva»', async ({ fioca }) => {
  const { window } = fioca
  let { sheet } = await openSettings(window)
  const think = sheet.getByRole('switch', { name: /Ragiona prima/ })
  const before = await think.isChecked()
  await think.click()
  await sheet.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(sheet).toBeHidden()
  await window.reload()
  ;({ sheet } = await openSettings(window))
  await expect(sheet.getByRole('switch', { name: /Ragiona prima/ })).toBeChecked({ checked: !before })
  await sheet.getByRole('switch', { name: /Ragiona prima/ }).click()
  await sheet.getByRole('button', { name: 'Chiudi', exact: true }).click()
})

test('a new language shows at once, and a wrong field opens its tab', async ({ fioca }) => {
  const { window } = fioca
  const { sheet, tab } = await openSettings(window)
  await sheet.getByRole('button', { name: /^Lingua · Language/ }).click()
  await window.getByRole('menuitemradio', { name: 'English' }).click()
  await expect(sheet.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await sheet.getByRole('button', { name: /^Lingua · Language/ }).click()
  await window.getByRole('menuitemradio', { name: 'Italiano' }).click()

  await tab('Modello')
  const results = sheet.getByRole('spinbutton', { name: 'Risultati per ricerca web' })
  await results.fill('20')
  await tab('Generali')
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(results).toBeVisible()
  await results.fill('4')

  await sheet.getByRole('textbox', { name: 'Python per la ricerca web' }).fill('/usr/bin/altro')
  await tab('Generali')
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(sheet.getByText('Il file deve chiamarsi python')).toBeVisible()
  await sheet.getByRole('textbox', { name: 'Python per la ricerca web' }).fill('python3')
  await expect(sheet.getByText('Il file deve chiamarsi python')).toBeHidden()

  await sheet.getByRole('button', { name: /^Server del modello/ }).click()
  await window.getByRole('menuitemradio', { name: 'Formato OpenAI' }).click()
  await sheet.getByRole('textbox', { name: 'Indirizzo del server' }).fill('https://esempio.invalid/v1')
  await expect(sheet.getByText('Questo indirizzo non è il tuo computer')).toBeVisible()
})

test('the phone tab says who gets in, and the general one opens the checklist', async ({ fioca }) => {
  const { window } = fioca
  const { sheet, tab } = await openSettings(window)
  await tab('Telefono')
  await expect(sheet.getByText('Telefono e altri computer non trovano Fioca')).toBeVisible()
  // ! Each switch saves at once: the test copy is open to the network until the end of the test.
  const alone = sheet.getByRole('switch', { name: 'Solo questo computer' })
  await alone.click()
  await expect(sheet.getByText('chiunque sia sulla tua Wi-Fi')).toBeVisible()
  await sheet.getByRole('switch', { name: 'Codice per gli altri dispositivi' }).click()
  // The link comes once the switch is saved; a computer with no network says so instead. Never «save first».
  const link = sheet.getByRole('textbox', { name: 'Link di accesso' })
  await expect(link.or(sheet.getByText('Nessun indirizzo di rete trovato'))).toBeVisible()
  if (await link.isVisible()) await expect(link).toHaveValue(/#accesso=/)
  await alone.click()
  await expect(sheet.getByText('Telefono e altri computer non trovano Fioca')).toBeVisible()

  await tab('Generali')
  await sheet.getByRole('button', { name: /Controlla che sia tutto a posto/ }).click()
  await expect(window.getByRole('dialog', { name: 'Prepariamo Fioca' })).toBeVisible()
  await expect(sheet).toBeHidden()
})

test('a copy of the chats is put back from the data tab', async ({ fioca }) => {
  const { window } = fioca
  const copy = await window.evaluate(() => (globalThis as any).lume.leggiArchivio())
  const text = JSON.stringify(copy).replaceAll(SEEDED_TITLE, 'Il faro di prima')
  const { sheet, tab } = await openSettings(window)
  await tab('Dati')
  const picker = sheet.locator('input[type="file"]')
  await picker.setInputFiles({ name: 'rotta.json', mimeType: 'application/json', buffer: Buffer.from('{') })
  await expect(sheet.getByText('Questo file non si legge.')).toBeVisible()

  window.once('dialog', (dialog) => void dialog.accept())
  await picker.setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(text) })
  await expect(sheet).toBeHidden()
  const list = window.getByRole('navigation', { name: 'Conversazioni' })
  await expect(list.getByText('Il faro di prima')).toBeVisible()
})
