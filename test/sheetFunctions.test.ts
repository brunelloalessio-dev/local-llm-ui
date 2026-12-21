// The functions with conditions, texts and dates of the sheet (`shared/sheetFormula.ts`, `shared/sheetFunctions.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as XLSX from 'xlsx'
import { gridWorkbook } from '../src/shared/office/gridWorkbook'
import { cellResult, excelFormula } from '../src/shared/sheetFormula'
import { dateSerial, serialDate } from '../src/shared/sheetValue'

const GRID = [
  ['Voce', 'Categoria', 'Importo', 'Data'],
  ['Gasolio', 'Auto', '62,40 €', '12/11/26'],
  ['Pedaggio', 'auto', '18,90 €', '03/11/2026'],
  ['Libri', 'Casa', '10', '28/10/26'],
  ['Luce', 'Casa', '40', '2026-12-01']
]
/** The value of a formula written under the table. */
const value = (formula: string) => cellResult([...GRID, ['', '', '', formula]], 5, 3)

test('SE chooses, compares texts without capitals, and leaves the other way alone', () => {
  assert.deepEqual(value('=SE(C2>50;"caro";"ok")'), { text: 'caro' })
  assert.deepEqual(value('=SE(C3>=50;"caro";"ok")'), { text: 'ok' })
  assert.deepEqual(value('=IF(B2="AUTO",1,2)'), { number: 1 })
  assert.deepEqual(value('=SE(C2<>0;C3/C2;0)'), { number: 0.302884615384615 })
  // Only the way taken is computed: a division by nothing on the other side does no harm.
  assert.deepEqual(value('=SE(C2=0;1/0;"fatto")'), { text: 'fatto' })
  assert.deepEqual(value('=1/0'), { error: 'value' })
  assert.deepEqual(value('=C2>50'), { truth: true })
  assert.deepEqual(value('=SE(C2>1000;1)'), { truth: false })
  assert.deepEqual(value('=SE(A2="Gasolio, diesel; ecc.";1;2)'), { number: 2 })
  assert.deepEqual(value('=SE(C9="";"vuota";"piena")'), { error: 'ref' })
  assert.deepEqual(cellResult([['', '=SE(A1="";"vuota";"piena")']], 0, 1), { text: 'vuota' })
})

test('SOMMA.SE and CONTA.SE read a criterion as a spreadsheet does', () => {
  assert.deepEqual(value('=SOMMA.SE(B2:B5;"Auto";C2:C5)'), { number: 81.3 })
  assert.deepEqual(value('=SUMIF(B2:B5,"casa",C2:C5)'), { number: 50 })
  assert.deepEqual(value('=SOMMA.SE(C2:C5;">18,90")'), { number: 102.4 })
  assert.deepEqual(value('=CONTA.SE(C2:C5;"<=40")'), { number: 3 })
  assert.deepEqual(value('=CONTA.SE(B2:B5;B4)'), { number: 2 })
  assert.deepEqual(value('=CONTA.SE(B2:B5;"<>auto")'), { number: 2 })
  assert.deepEqual(value('=COUNTIF(A2:A5,"*l*")'), { number: 3 })
  assert.deepEqual(value('=CONTA.SE(D2:D5;">=01/11/2026")'), { number: 3 })
  assert.deepEqual(value('=CONTA.SE(C2;">1")'), { number: 1 })
})

test('CERCA.VERT finds a row; without the last word it wants a column in order', () => {
  assert.deepEqual(value('=CERCA.VERT("libri";A2:C5;3;FALSO)'), { number: 10 })
  assert.deepEqual(value('=VLOOKUP("Luce",A2:C5,2,FALSE)'), { text: 'Casa' })
  assert.deepEqual(value('=CERCA.VERT("Gas";A2:C5;3;FALSO)'), { error: 'missing' })
  assert.deepEqual(value('=CERCA.VERT("Luce";A2:C5;9;FALSO)'), { error: 'ref' })
  const bands = [
    ['0', '23%'],
    ['28000', '35%'],
    ['50000', '43%'],
    ['=CERCA.VERT(30000;A1:B3;2)', '=CERCA.VERT(-5;A1:B3;2)']
  ]
  assert.deepEqual(cellResult(bands, 3, 0), { number: 0.35 })
  assert.deepEqual(cellResult(bands, 3, 1), { error: 'missing' })
  // Nearest value on a column out of order: a spreadsheet would answer at random, here it says so.
  assert.deepEqual(value('=CERCA.VERT("Luce";A2:C5;3)'), { error: 'missing' })
})

test('dates are days: today, the days between two, and years or months apart', () => {
  const today = new Date()
  const serial = dateSerial(today.getFullYear(), today.getMonth() + 1, today.getDate())
  assert.deepEqual(value('=OGGI()'), { number: serial, date: true })
  assert.deepEqual(value('=TODAY()-1'), { number: serial - 1, date: true })
  assert.deepEqual(value('=D5-D2'), { number: 19 })
  assert.deepEqual(value('=GIORNI(D5;D2)'), { number: 19 })
  assert.deepEqual(value('=DAYS(D5,D2)'), { number: 19 })
  assert.deepEqual(value('=D2+30'), { number: dateSerial(2026, 12, 12), date: true })
  const ages = [['31/01/2024', '01/03/2025', '=DATA.DIFF(A1;B1;"Y")', '=DATEDIF(A1,B1,"m")', '=DATA.DIFF(A1;B1;"g")']]
  assert.deepEqual(
    [2, 3, 4].map((column) => cellResult(ages, 0, column)),
    [{ number: 1 }, { number: 13 }, { number: 395 }]
  )
  assert.deepEqual(value('=DATA.DIFF(D5;D2;"d")'), { error: 'value' })
  assert.deepEqual(serialDate(dateSerial(2026, 12, 25)), { year: 2026, month: 12, day: 25 })
  // The day zero of spreadsheets.
  assert.equal(dateSerial(2026, 1, 1), 46023)
  // A date that is not on the calendar is a text.
  assert.deepEqual(cellResult([['31/02/2026', '=A1+1']], 0, 1), { error: 'value' })
})

test('signs follow the order of a spreadsheet', () => {
  assert.deepEqual(value('=-2^2'), { number: 4 })
  assert.deepEqual(value('=2^3^2'), { number: 64 })
  assert.deepEqual(value('=10-2-3'), { number: 5 })
  assert.deepEqual(value('=200*22%'), { number: 44 })
  assert.deepEqual(value('=1+2>2'), { truth: true })
  assert.deepEqual(value('=0,1+0,2'), { number: 0.3 })
  for (const broken of ['=', '=1+', '=(1', '=1)', '=SE(', '=A1:B2', '="aperta', '=SOMMA()'])
    assert.ok('error' in value(broken), broken)
})

test('the Excel file has the English names, and the values a spreadsheet would show', () => {
  assert.equal(excelFormula('=SOMMA.SE(B2:B5;"Auto, moto";C2:C5)*1,5'), 'SUMIF(B2:B5,"Auto, moto",C2:C5)*1.5')
  assert.equal(excelFormula('=CERCA.VERT("x";A2:C5;3;FALSO)'), 'VLOOKUP("x",A2:C5,3,FALSE)')
  assert.equal(excelFormula('=DATA.DIFF(A1;OGGI();"a")'), 'DATEDIF(A1,TODAY(),"Y")')
  assert.equal(excelFormula('=GIORNI(B1;A1)'), '_xlfn.DAYS(B1,A1)')
  const grid = [
    ...GRID,
    ['=SE(C2>50;"caro & bello";"ok")', '=C2>50', '=CONTA.SE(C2:C5;">18,90")', '=D2+30'],
    ['=D5-D2', '=CERCA.VERT("no";A2:C5;3;FALSO)', '', '']
  ]
  const sheet = XLSX.read(gridWorkbook('Prova', grid), { type: 'array', cellNF: true, cellFormula: true }).Sheets.Prova
  assert.deepEqual([sheet.A6.f, sheet.A6.v], ['IF(C2>50,"caro & bello","ok")', 'caro & bello'])
  assert.deepEqual([sheet.B6.f, sheet.B6.v, sheet.B6.t], ['C2>50', true, 'b'])
  assert.deepEqual([sheet.C6.f, sheet.C6.v], ['COUNTIF(C2:C5,">"&18.9)', 2])
  // Dates are dates in the file, or «D5-D2» would fail there.
  assert.equal(sheet.D2.v, dateSerial(2026, 11, 12))
  assert.ok(XLSX.SSF.is_date(String(sheet.D2.z)))
  assert.deepEqual(
    [sheet.D6.f, sheet.D6.v, XLSX.SSF.is_date(String(sheet.D6.z))],
    ['D2+30', dateSerial(2026, 12, 12), true]
  )
  assert.equal(sheet.A7.v, 19)
  // A formula with no answer today may have one tomorrow: it stays a formula.
  assert.deepEqual([sheet.B7.t, sheet.B7.f], ['e', 'VLOOKUP("no",A2:C5,3,FALSE)'])
})

test('the file never carries a formula Excel would refuse', () => {
  assert.equal(excelFormula('=ARROTONDA(C2)'), 'ROUND(C2,0)')
  const grid = [['1', '', '=A1/B1', '=SE(1)', '=D9', '=#RIF!+1', '=G1']]
  const sheet = XLSX.read(gridWorkbook('Errori', grid), { type: 'array', cellFormula: true }).Sheets.Errori
  assert.equal(sheet.C1.f, 'A1/B1')
  assert.equal(sheet.E1.f, 'D9')
  // Too few arguments, a cell that is gone, a cell that reads itself: a text, or the file would need a repair.
  for (const at of ['D1', 'F1', 'G1']) assert.equal(sheet[at].f, undefined, at)
})

test('CERCA.VERT near a value skips empty rows and values of another kind', () => {
  const grid = [
    ['1', 'a'],
    ['2', 'b'],
    ['3', 'c'],
    ['', ''],
    ['=CERCA.VERT(2,5;A1:B4;2)', '=CERCA.VERT("abc";A1:B4;2)']
  ]
  assert.deepEqual(cellResult(grid, 4, 0), { text: 'b' })
  assert.deepEqual(cellResult(grid, 4, 1), { error: 'missing' })
})
