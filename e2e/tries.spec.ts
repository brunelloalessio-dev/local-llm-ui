// The sheet with the first things to try.
import { expect, test } from './app'

test('a first try writes its request, and the others open their parts', async ({ fioca }) => {
  const { window } = fioca
  const button = window.getByRole('button', { name: 'Prime prove' })
  await button.click()
  const sheet = window.getByRole('dialog', { name: 'Prime prove' })
  await expect(sheet).toContainText('di 6 fatte')

  await sheet.getByRole('button', { name: 'Mostra i passi' }).click()
  await expect(sheet.getByRole('radio', { name: /Nessuno/ })).toBeChecked()
  await sheet.getByRole('button', { name: 'Chiudi i passi' }).click()
  await expect(sheet.getByRole('radio', { name: /Nessuno/ })).toBeHidden()

  await sheet.getByRole('button', { name: 'Controlla i collegamenti' }).click()
  const checklist = window.getByRole('dialog', { name: 'Prepariamo Fioca' })
  await expect(checklist).toBeVisible()
  await checklist.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(checklist).toBeHidden()

  await button.click()
  const row = sheet.getByRole('listitem').filter({ hasText: 'Cerca una notizia sul web' })
  await row.getByRole('button', { name: 'Prova' }).click()
  await expect(sheet).toBeHidden()
  await expect(window.locator('#messaggio')).toHaveValue(/Che notizie ci sono oggi/)
  await expect(window.getByRole('button', { name: 'Ricerca web' })).toHaveAttribute('aria-pressed', 'true')
  await expect(window.getByText('La richiesta è già scritta')).toBeVisible()
})

test('the entry can be taken off the bar and put back from the settings', async ({ fioca }) => {
  const { window } = fioca
  const entry = window.getByRole('button', { name: 'Prime prove' })
  await window.getByRole('button', { name: 'Nascondi dalla barra' }).click()
  await expect(entry).toBeHidden()
  await window.getByRole('button', { name: 'Impostazioni' }).click()
  await window.getByRole('switch', { name: /Prime prove nella barra/ }).check()
  await window.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(entry).toBeVisible()
})
