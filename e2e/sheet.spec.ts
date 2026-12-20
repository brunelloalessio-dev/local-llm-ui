// «Apri come foglio»: a table of an answer opens as an editable sheet whose formulas Fioca computes.
import { expect, test } from './app'

const TABLE = `| Data | Voce | Importo |
| --- | --- | ---: |
| 12/11/26 | Gasolio | 62,40 € |
| 03/11/26 | Farmacia | 18,90 € |
| 28/10/26 | Dentista | 120,00 € |`

test('a table opens as a sheet, a formula adds a column, and the chat is not changed', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(TABLE)
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Le spese?')
  await window.getByRole('button', { name: 'Invia' }).click()
  await window.locator('.table-frame').last().getByRole('button', { name: 'Foglio' }).click()
  const sheet = window.getByRole('dialog', { name: 'Foglio' })
  await expect(sheet.getByRole('grid')).toBeVisible()
  await expect(sheet.getByRole('gridcell', { name: 'Farmacia' })).toBeVisible()
  // An empty row waits under the table for a total.
  const total = sheet.getByRole('row').nth(5).getByRole('gridcell').nth(3)
  await total.dblclick()
  await window.keyboard.type('=SOMMA(C2:C4)')
  await window.keyboard.press('Enter')
  await expect(total).toHaveText('201,3')
  // Escape while a cell is being written undoes that cell only: the sheet stays open.
  const note = sheet.getByRole('row').nth(5).getByRole('gridcell').nth(2)
  await note.dblclick()
  await window.keyboard.type('Totale')
  await window.keyboard.press('Escape')
  await expect(sheet).toBeVisible()
  await expect(note).toHaveText('')
  await total.click()
  await expect(sheet.getByRole('textbox', { name: 'Formula' })).toHaveValue('=SOMMA(C2:C4)')
  await expect(sheet.getByRole('button', { name: 'Scarica .xlsx' })).toBeVisible()
  await sheet.getByRole('button', { name: 'Chiudi' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(window.locator('.table-frame').last().locator('tbody tr')).toHaveCount(3)
})

test('the expenses open as a sheet from their download menu, amounts as numbers', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(
    '```spese\n' +
      JSON.stringify({
        righe: [
          { data: '2026-12-01', voce: 'Gasolio', importo: 60.5, categoria: 'Auto' },
          { data: '2026-12-03', voce: 'Spesa', importo: 42.1, categoria: 'Casa' }
        ]
      }) +
      '\n```'
  )
  await window.getByRole('textbox', { name: 'Messaggio' }).fill('Le spese')
  await window.getByRole('textbox', { name: 'Messaggio' }).press('Enter')
  await window.getByRole('button', { name: 'Scarica' }).click()
  await window.getByRole('menuitem', { name: 'Apri come foglio' }).click()
  const sheet = window.getByRole('dialog', { name: 'Foglio' })
  await expect(sheet.getByRole('heading', { name: 'Spese' })).toBeVisible()
  const total = sheet.getByRole('row').nth(4).getByRole('gridcell').nth(4)
  await total.dblclick()
  await window.keyboard.type('=SOMMA(D2:D3)')
  await window.keyboard.press('Enter')
  await expect(total).toHaveText('102,6')
})
