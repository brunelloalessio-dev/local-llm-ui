import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as XLSX from 'xlsx'
import { parseExpenses } from '../src/shared/expenses'
import { expensesWorkbook, sheetName } from '../src/shared/office/expensesWorkbook'

const table = parseExpenses(
  JSON.stringify({
    titolo: 'Spese 730',
    righe: [
      { data: '2026-03-04', voce: 'Visita', importo: 120.5, categoria: 'Salute' },
      { voce: 'Farmaci', importo: 30, categoria: 'Salute' },
      { voce: 'Interessi mutuo', importo: '1.234,56', categoria: 'Mutuo/casa' },
      { voce: '=SOMMA(A1)', importo: 10, categoria: '' }
    ]
  })
)!

test('the workbook opens in a spreadsheet reader with one sheet for all rows and one per category', () => {
  const book = XLSX.read(expensesWorkbook(table), { type: 'array' })
  assert.deepEqual(book.SheetNames.slice(0, 1), ['Tutte'])
  assert.equal(book.SheetNames.length, 1 + table.totals.length)
  const all = XLSX.utils.sheet_to_json<Record<string, unknown>>(book.Sheets.Tutte)
  assert.equal(all.length, 4)
  assert.equal(all[0].Importo, 120.5)
  assert.equal(all[2].Importo, 1234.56)
})

test('each category sheet holds only its rows and a total that is a number', () => {
  const book = XLSX.read(expensesWorkbook(table), { type: 'array' })
  const health = book.SheetNames.find((name) => name.startsWith('Salute'))!
  const rows = XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[health], { header: 1 })
  const last = rows[rows.length - 1]
  assert.equal(last[last.length - 1], 150.5)
  assert.equal(rows.length, 1 + 2 + 1)
})

test('a text that looks like a formula stays text', () => {
  const book = XLSX.read(expensesWorkbook(table), { type: 'array' })
  const cell = Object.values(book.Sheets.Tutte).find((item) => (item as { v?: unknown }).v === '=SOMMA(A1)') as {
    t: string
    f?: string
  }
  assert.equal(cell.t, 's')
  assert.equal(cell.f, undefined)
})

test('sheet names are safe: no forbidden characters, at most 31 long, never repeated', () => {
  assert.equal(sheetName('Mutuo/casa: [2026]?', []), 'Mutuo casa   2026')
  assert.equal(sheetName('x'.repeat(50), []).length, 31)
  assert.notEqual(sheetName('Salute', ['Salute']), 'Salute')
  assert.equal(sheetName('', []), 'Altro')
  assert.equal(sheetName("'Sconti'", []), 'Sconti')
  assert.notEqual(sheetName('History', []).toLowerCase(), 'history')
})

test('the day of an expense is a date, and one not written as a day stays text', () => {
  const rows = [
    { data: '2026-03-04', voce: 'Visita', importo: 10, categoria: 'Salute' },
    { data: '2026-02-30', voce: 'Farmaci', importo: 5, categoria: 'Salute' },
    { data: '0000-00-00', voce: 'Analisi', importo: 5, categoria: 'Salute' }
  ]
  const read = parseExpenses(JSON.stringify({ righe: rows }))!
  const sheet = XLSX.read(expensesWorkbook(read), { type: 'array', cellNF: true }).Sheets.Tutte
  assert.equal(sheet.A2.t, 'n')
  assert.equal(sheet.A2.v, 46085)
  assert.equal(sheet.A2.z, 'dd/mm/yyyy')
  // A day that does not exist is not moved to the next one.
  assert.notEqual(sheet.A3?.t, 'n')
  assert.notEqual(sheet.A4?.t, 'n')
})
