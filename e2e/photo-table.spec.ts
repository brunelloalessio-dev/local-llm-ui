// The photo of a table: its card with the cells to check in amber, and the sheet where they are corrected.
import type { Page } from '@playwright/test'
import { expect, openEntry, test } from './app'

const ROWS = [
  ['Nome', 'Ore', 'Euro'],
  ['Anna', '12', '96,00'],
  ['Luca', '17', '136,00'],
  ['Sara', '9', '72,50']
]

/** The picture of a table with its lines. */
async function tablePhoto(window: Page): Promise<Buffer> {
  const data = await window.evaluate((rows) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 1000, height: 700 })
    const pen = canvas.getContext('2d')!
    pen.fillStyle = '#fbfaf5'
    pen.fillRect(0, 0, 1000, 700)
    pen.fillStyle = '#1b1b1b'
    pen.font = '44px Helvetica, Arial, sans-serif'
    rows.forEach((row, r) =>
      row.forEach((cell, c) => {
        pen.strokeRect(60 + c * 290, 80 + r * 110, 290, 110)
        pen.fillText(cell, 90 + c * 290, 150 + r * 110)
      })
    )
    return canvas.toDataURL('image/png').split(',')[1]
  }, ROWS)
  return Buffer.from(data, 'base64')
}

test('a wrong cell is in amber on the card and in the sheet, until it is corrected', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  // The model reads 11 for 17. Where nothing else reads the photo, its second look, by columns, sees the right one.
  // ! Also on a Mac: Vision reads nothing on those of GitHub, which are virtual machines.
  const wrong = ROWS.map((row, r) => (r === 2 ? ['Luca', '11', '136,00'] : row))
  ollama.chores.push(
    '{"tipo":"tabella"}',
    JSON.stringify({ titolo: 'Turni di marzo', righe: wrong }),
    JSON.stringify({ colonne: ROWS[0].map((_, c) => ROWS.map((row) => row[c])) })
  )
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('button', { name: 'Fotografa una carta' }).click()
  await (await chooser).setFiles({ name: 'turni.png', mimeType: 'image/png', buffer: await tablePhoto(window) })

  const card = window.getByRole('region', { name: 'Turni di marzo' })
  await expect(card.getByText('4 righe, 3 colonne')).toBeVisible()
  await expect(card.getByText('1 cella da controllare.')).toBeVisible()
  // Where the Mac did read, the second look was not asked for: it must not answer something else.
  ollama.chores.length = 0
  await expect(card.getByRole('cell', { name: '11, da controllare' })).toBeVisible()
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/photo-table.png` })

  // Kept as it is, it is still in amber when it is opened again from the collection.
  await card.getByRole('button', { name: 'Tieni' }).click()
  await expect(card.getByRole('button', { name: 'Tenuta' })).toBeVisible()
  await openEntry(window, 'Raccolta')
  await window
    .getByRole('dialog')
    .getByRole('button', { name: /^(Apri )?«?Turni di marzo/ })
    .first()
    .click()
  await expect(window.locator('.sheet-doubt')).toHaveText('11')
  await window.getByRole('dialog', { name: 'Foglio' }).getByRole('button', { name: 'Chiudi' }).click()
  await window.keyboard.press('Escape')

  await card.getByRole('button', { name: 'Apri nel foglio' }).click()
  const sheet = window.getByRole('dialog', { name: 'Foglio' })
  const cell = sheet.getByRole('gridcell', { name: '11', exact: true })
  await expect(cell).toHaveClass(/sheet-doubt/)
  await expect(sheet.getByText('1 cella da controllare.')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/photo-table-sheet.png` })
  // Said to be right, it is no longer in amber; undone, it is again.
  await cell.click()
  await sheet.getByRole('button', { name: 'È giusta' }).click()
  await expect(cell).not.toHaveClass(/sheet-doubt/)
  await sheet.getByRole('button', { name: 'Annulla' }).click()
  await expect(cell).toHaveClass(/sheet-doubt/)
  // A row added above takes the amber along, and writing the cell settles it.
  await sheet.getByRole('button', { name: 'Riga 2' }).click()
  await window.getByRole('menuitem', { name: 'Aggiungi sopra' }).click()
  await expect(cell).toHaveClass(/sheet-doubt/)
  await cell.click()
  await sheet.getByLabel('Formula').fill('17')
  await expect(sheet.locator('.sheet-doubt')).toHaveCount(0)
  await expect(sheet.getByText('da controllare')).toHaveCount(0)
})
