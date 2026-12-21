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

test('an attached CSV opens as a sheet from its viewer, and its formulas work', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window
    .locator('input[type=file]')
    .nth(1)
    .setInputFiles({
      name: 'banca.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('Data;Voce;Importo\n1/12/26;Gasolio;62,40\n3/12/26;Affitto;1.200,00\n')
    })
  await window.locator('#messaggio').fill('Guarda i conti')
  await window.getByRole('button', { name: 'Invia' }).click()
  await window.locator('[data-bolla]').getByRole('button', { name: 'banca.csv' }).click()
  await window.getByRole('button', { name: 'Apri come foglio' }).click()
  const sheet = window.getByRole('dialog', { name: 'Foglio' })
  await expect(sheet.getByRole('heading', { name: 'banca' })).toBeVisible()
  const total = sheet.getByRole('row').nth(4).getByRole('gridcell').nth(3)
  await total.dblclick()
  await window.keyboard.type('=SOMMA(C2:C3,10)')
  await window.keyboard.press('Enter')
  await expect(total).toHaveText('1272,4')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/sheet-file.png` })
  await sheet.getByRole('button', { name: 'Chiudi' }).click()
  await expect(sheet).toHaveCount(0)
})

test('a sheet from the bottom keeps its fields when the window widens, and slides away when closed', async ({
  fioca
}) => {
  const { window } = fioca
  await window.setViewportSize({ width: 500, height: 760 })
  await window.getByRole('button', { name: 'Conversazioni', exact: true }).click()
  await window.getByRole('button', { name: 'Liste' }).click()
  const sheet = window.getByRole('dialog')
  const field = sheet.getByRole('textbox', { name: 'Cosa aggiungere' })
  await field.fill('mezzo chilo di')
  await window.setViewportSize({ width: 900, height: 760 })
  await expect(field).toHaveValue('mezzo chilo di')
  await sheet.getByRole('button', { name: 'Chiudi' }).click()
  await expect(window.locator('[data-vaul-drawer][data-state=closed]')).toHaveCount(1)
  await expect(sheet).toHaveCount(0)
})

test('rows and columns are added, sorted and taken back, and a condition gives a word', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(TABLE)
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Le spese?')
  await window.getByRole('button', { name: 'Invia' }).click()
  await window.locator('.table-frame').last().getByRole('button', { name: 'Foglio' }).click()
  const sheet = window.getByRole('dialog', { name: 'Foglio' })
  const cell = (row: number, column: number) => sheet.getByRole('row').nth(row).getByRole('gridcell').nth(column)
  await cell(2, 4).dblclick()
  await window.keyboard.type('=SE(C2>50;"cara";"ok")')
  await window.keyboard.press('Enter')
  await expect(cell(2, 4)).toHaveText('cara')

  // By amount, from the smallest: the formula follows its row.
  await sheet.getByRole('button', { name: 'Colonna C' }).click()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/sheet-menu.png` })
  await window.getByRole('menuitem', { name: 'Ordina A → Z' }).click()
  await expect(cell(2, 2)).toHaveText('Farmacia')
  await expect(cell(3, 4)).toHaveText('cara')
  await sheet.getByRole('button', { name: 'Riga 2' }).click()
  await window.getByRole('menuitem', { name: 'Aggiungi sopra' }).click()
  await expect(cell(3, 2)).toHaveText('Farmacia')
  await expect(cell(4, 4)).toHaveText('cara')

  // Taken back one at a time, from the keyboard and from the button, and done again.
  await window.keyboard.press('ControlOrMeta+z')
  await expect(cell(2, 2)).toHaveText('Farmacia')
  await sheet.getByRole('button', { name: 'Annulla' }).click()
  await expect(cell(2, 2)).toHaveText('Gasolio')
  await window.keyboard.press('ControlOrMeta+Shift+z')
  await expect(cell(2, 2)).toHaveText('Farmacia')

  // Letters typed in the formula bar are one change.
  await cell(3, 4).click()
  await sheet.getByRole('textbox', { name: 'Formula' }).fill('')
  await sheet.getByRole('textbox', { name: 'Formula' }).pressSequentially('prova')
  await expect(cell(3, 4)).toHaveText('prova')
  await window.keyboard.press('ControlOrMeta+z')
  await expect(cell(3, 4)).toHaveText('cara')
})
