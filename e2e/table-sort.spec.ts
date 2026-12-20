// Tables in answers: a tap on a heading sorts by that column (numbers as numbers), the lens filters the rows.
import { expect, test } from './app'

const TABLE = `Ecco le spese:

| Data | Voce | Importo |
| --- | --- | ---: |
| 12/11/26 | Gasolio | 62,40 € |
| 03/11/26 | Farmacia | 18,90 € |
| 28/10/26 | Dentista | 120,00 € |
| 15/10/26 | Bolletta luce | 1.200,50 € |
| 02/10/26 | Libri | 9,99 € |
| 20/09/26 | Farmacia | 7,00 € |`

test('a table sorts by a column and filters its rows', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(TABLE)
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Le spese?')
  await window.getByRole('button', { name: 'Invia' }).click()
  const frame = window.locator('.table-frame').last()
  const firstAmount = frame.locator('tbody tr').first().locator('td').nth(2)
  await expect(firstAmount).toHaveText('62,40 €')
  await frame.getByRole('button', { name: 'Importo' }).click()
  await expect(firstAmount).toHaveText('7,00 €')
  await expect(frame.locator('th').nth(2)).toHaveAttribute('aria-sort', 'ascending')
  await frame.getByRole('button', { name: 'Importo' }).click()
  await expect(firstAmount).toHaveText('1.200,50 €')
  await frame.getByRole('button', { name: 'Importo' }).click()
  await expect(firstAmount).toHaveText('62,40 €')
  // The lens opens the filter; every word must be in the row.
  await frame.getByRole('button', { name: 'Filtra' }).click()
  await frame.getByRole('textbox', { name: 'Filtra' }).fill('farmacia')
  await expect(frame.locator('tbody tr')).toHaveCount(2)
  await expect(frame.getByText('2 di 6 righe')).toBeVisible()
  await frame.getByRole('button', { name: 'Togli il filtro' }).click()
  await expect(frame.locator('tbody tr')).toHaveCount(6)
})

test('an empty cell stays last in both directions', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push('| Voce | Importo |\n| --- | --- |\n| A | 5 |\n| B |  |\n| C | 9 |')
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Tabella')
  await window.getByRole('button', { name: 'Invia' }).click()
  const frame = window.locator('.table-frame').last()
  const lastName = frame.locator('tbody tr').last().locator('td').first()
  await frame.getByRole('button', { name: 'Importo' }).click()
  await expect(lastName).toHaveText('B')
  await frame.getByRole('button', { name: 'Importo' }).click()
  await expect(frame.locator('tbody tr').first().locator('td').first()).toHaveText('C')
  await expect(lastName).toHaveText('B')
})
