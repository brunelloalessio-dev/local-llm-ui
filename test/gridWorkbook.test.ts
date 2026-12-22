// The sheet saved as .xlsx (`shared/office/gridWorkbook.ts`), checked by reading it back with SheetJS.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as XLSX from 'xlsx'
import { gridWorkbook } from '../src/shared/office/gridWorkbook'
import { excelFormula } from '../src/shared/sheetFormula'

test('Italian formulas become the English ones a spreadsheet stores', () => {
  assert.equal(excelFormula('=SOMMA(C2:C4)'), 'SUM(C2:C4)')
  assert.equal(excelFormula('=ARROTONDA(C2*1,22;1)'), 'ROUND(C2*1.22,1)')
  assert.equal(excelFormula('=media(B2:B3)+conta(B2:B3)'), 'AVERAGE(B2:B3)+COUNT(B2:B3)')
  assert.equal(excelFormula('=round(C3/3, 2)'), 'ROUND(C3/3, 2)')
})

test('the workbook keeps texts, numbers and formulas with their value', () => {
  const grid = [
    ['Voce', 'Importo'],
    ['Gasolio', '62,40 €'],
    ['=cmd|calc', '18,90'],
    ['Totale', '=SOMMA(B2:B3)'],
    ['Errore', '=FOO(1)']
  ]
  const book = XLSX.read(gridWorkbook('Spese', grid), { type: 'array', cellFormula: true })
  assert.deepEqual(book.SheetNames, ['Spese'])
  const sheet = book.Sheets.Spese
  assert.equal(sheet.A2.v, 'Gasolio')
  assert.equal(sheet.B2.v, 62.4)
  assert.equal(sheet.B4.f, 'SUM(B2:B3)')
  assert.equal(sheet.B4.v, 81.3)
  // A cell that only looks like a formula, or one Fioca cannot compute, stays text.
  assert.equal(sheet.A3.v, '=cmd|calc')
  assert.equal(sheet.A3.f, undefined)
  assert.equal(sheet.B5.v, '=FOO(1)')
  assert.equal(sheet.B5.f, undefined)
})

test('percentages keep their value and look, and codes stay text', () => {
  const grid = [['22%', '00123', '12345678901234567', '=A1*100']]
  const sheet = XLSX.read(gridWorkbook('Codici', grid), { type: 'array', cellNF: true }).Sheets.Codici
  assert.equal(sheet.A1.v, 0.22)
  assert.match(String(sheet.A1.w), /22.*%/)
  assert.equal(sheet.B1.v, '00123')
  assert.equal(sheet.C1.v, '12345678901234567')
  assert.equal(sheet.D1.v, 22)
})
