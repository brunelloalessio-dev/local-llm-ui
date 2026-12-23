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
  assert.equal(excelFormula('=round(C3/3, 2)'), 'ROUND(C3/3,2)')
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

test('days are written day first for every program, and a share of an amount is an amount', () => {
  const grid = [['25/12/2026', '700,00', '22%', '=B1*C1', '=C1*2', '=A1+1', '=B1*2', '=B1*0,5']]
  const sheet = XLSX.read(gridWorkbook('Date', grid), { type: 'array', cellNF: true }).Sheets.Date
  // ! Not the built-in short date: Numbers shows that one month first on an Italian Mac (22/12/2026).
  assert.equal(sheet.A1.z, 'dd/mm/yyyy')
  assert.equal(sheet.F1.z, 'dd/mm/yyyy')
  // Without a format of its own Numbers takes the one of the percentage: 154 was shown as 15400%.
  assert.equal(sheet.D1.v, 154)
  assert.equal(sheet.D1.z, '#,##0.00')
  assert.equal(sheet.E1.z, '#,##0.00')
  assert.equal(sheet.G1.z, 'General')
  assert.equal(sheet.H1.z, 'General')
})

test('a column is wide enough for the days and the texts in it', () => {
  const grid = [
    ['Dal', 'Voce', 'IVA'],
    ['25/12/2026', 'Una spesa con un nome piuttosto lungo', '22%'],
    ['=A2+1', 'x'.repeat(200), '']
  ]
  const columns = XLSX.read(gridWorkbook('Date', grid), { type: 'array', cellStyles: true }).Sheets.Date['!cols']!
  assert.ok(columns[0].width! >= 12)
  assert.ok(columns[1].width! >= 38 && columns[1].width! <= 40)
  assert.ok(columns[2].width! >= 9)
})

test('a share locked with dollars, and wide amounts, are written right too', () => {
  const grid = [
    ['IVA', '22%'],
    ['5000000', '=A2*$B$1'],
    ['100', '=A3*B$1']
  ]
  const sheet = XLSX.read(gridWorkbook('Iva', grid), { type: 'array', cellNF: true, cellStyles: true }).Sheets.Iva
  assert.equal(sheet.B2.v, 1100000)
  assert.equal(sheet.B2.z, '#,##0.00')
  assert.equal(sheet.B3.z, '#,##0.00')
  // «1.100.000,00» is twelve characters.
  assert.ok(sheet['!cols']![1].width! >= 13)
})

test('a cell still to check is on amber in the file, and keeps its value and its format', () => {
  const grid = [
    ['Cosa', 'Quando', 'Euro'],
    ['Luca', '16/12/2026', '136,00'],
    ['Sara', '', '=C2*2']
  ]
  const marks = grid.map((row, r) => row.map(() => (r > 0 ? '?' : '')))
  const book = XLSX.read(gridWorkbook('Foto', grid, marks), {
    type: 'array',
    cellNF: true,
    cellStyles: true,
    cellFormula: true
  })
  const sheet = book.Sheets.Foto
  assert.deepEqual([sheet.A2.v, sheet.C2.v, sheet.C3.f, sheet.B2.z], ['Luca', 136, 'C2*2', 'dd/mm/yyyy'])
  assert.equal(sheet.C2.s?.fgColor?.rgb, 'FFE0A3')
  assert.equal(sheet.A2.s?.fgColor?.rgb, 'FFE0A3')
  assert.notEqual(sheet.A1.s?.fgColor?.rgb, 'FFE0A3')
})
