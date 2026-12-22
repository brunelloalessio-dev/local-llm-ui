// Formulas of the sheet (`shared/sheetFormula.ts`): computed by Fioca's calculator, never by eval.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cellResult, excelFormula } from '../src/shared/sheetFormula'

const GRID = [
  ['Voce', 'Quantità', 'Importo'],
  ['Gasolio', '2', '62,40 €'],
  ['Farmacia', '1', '18,90 €'],
  ['Libri', '', '9,99'],
  ['Totale', '=SOMMA(B2:B4)', '=SOMMA(C2:C4)']
]

/** The value of a formula written in the last row, third column. */
const value = (formula: string) => cellResult([...GRID.slice(0, 4), ['', '', formula]], 4, 2)

test('a cell that is not a formula is its text, and a formula with a sum adds the numbers of the range', () => {
  assert.deepEqual(cellResult(GRID, 1, 0), { text: 'Gasolio' })
  assert.deepEqual(cellResult(GRID, 4, 2), { number: 91.29 })
  assert.deepEqual(cellResult(GRID, 4, 1), { number: 3 })
})

test('the usual functions, in Italian and in English', () => {
  assert.deepEqual(value('=MEDIA(C2:C4)'), { number: 30.43 })
  assert.deepEqual(value('=AVERAGE(C2:C4)'), { number: 30.43 })
  assert.deepEqual(value('=MAX(C2:C4)'), { number: 62.4 })
  assert.deepEqual(value('=MIN(C2:C4)'), { number: 9.99 })
  assert.deepEqual(value('=CONTA(B2:B4)'), { number: 2 })
  assert.deepEqual(value('=ARROTONDA(C2*1,22;1)'), { number: 76.1 })
  assert.deepEqual(value('=round(C3/3, 2)'), { number: 6.3 })
})

test('arithmetic with cells, decimals with a comma, and a formula that reads another formula', () => {
  assert.deepEqual(value('=C2*1,22'), { number: 76.128 })
  assert.deepEqual(value('=(C2+C3)/2'), { number: 40.65 })
  assert.deepEqual(cellResult([['=A2*2'], ['=3+4']], 0, 0), { number: 14 })
})

test('what cannot be computed says why instead of running anything', () => {
  assert.deepEqual(value('=C9'), { error: 'ref' })
  assert.deepEqual(value('=A2+1'), { error: 'value' })
  assert.deepEqual(value('=FOO(C2)'), { error: 'name' })
  assert.deepEqual(value('=alert(1)'), { error: 'name' })
  assert.deepEqual(cellResult([['=A2'], ['=A1']], 0, 0), { error: 'cycle' })
  assert.deepEqual(value('=window.close()'), { error: 'name' })
  assert.deepEqual(value('=C2 & 1'), { error: 'value' })
})

test('a long chain of formulas is computed once per cell, without running out of stack', () => {
  // Each cell doubles the one above: computed afresh each time it would take 2^400 steps.
  const doubling = [['1'], ...Array.from({ length: 400 }, (_, row) => [`=A${row + 1}+A${row + 1}`])]
  const started = Date.now()
  assert.ok('number' in cellResult(doubling, 30, 0))
  assert.ok(Date.now() - started < 1000)
  const chain = [['0'], ...Array.from({ length: 499 }, (_, row) => [`=A${row + 1}+1`])]
  assert.deepEqual(cellResult(chain, 499, 0), { number: 499 })
})

test('a formula too long, or an average of nothing, is an error and not a wait', () => {
  assert.deepEqual(cellResult([[`=${'1+'.repeat(2000)}1`]], 0, 0), { error: 'value' })
  assert.deepEqual(
    cellResult(
      [
        ['=MEDIA(B1:B2)', ''],
        ['', '']
      ],
      0,
      0
    ),
    { error: 'value' }
  )
})

test('a comma splits the arguments the English way too, and stays a decimal comma in Italian', () => {
  assert.deepEqual(value('=SOMMA(B2,2)'), { number: 4 })
  assert.deepEqual(value('=SOMMA(B2,B3)'), { number: 3 })
  assert.deepEqual(value('=SOMMA(B2:B3,10)'), { number: 13 })
  assert.deepEqual(value('=SUM(1,2)'), { number: 3 })
  assert.deepEqual(value('=ROUND(C2/7,1)'), { number: 8.9 })
  // Italian names: without a cell before it, the comma is the decimal one, as in «1,5».
  assert.deepEqual(value('=SOMMA(1,5)'), { number: 1.5 })
  assert.deepEqual(value('=SOMMA(1,5;2)'), { number: 3.5 })
  assert.deepEqual(value('=SUM(1,5;2)'), { number: 3.5 })
  assert.deepEqual(value('=SOMMA(B2,2)*1,5'), { number: 6 })
})

test('the file gets the same arguments the sheet computed with', () => {
  assert.equal(excelFormula('=SOMMA(B2,2)'), 'SUM(B2,2)')
  assert.equal(excelFormula('=SOMMA(1,5;2)*1,22'), 'SUM(1.5,2)*1.22')
  assert.equal(excelFormula('=ARROTONDA(SOMMA(B2:B3,1)*1,22;1)'), 'ROUND(SUM(B2:B3,1)*1.22,1)')
  assert.equal(excelFormula('=SOMMA(1,5)'), 'SUM(1.5)')
})

test('a percentage is worth its hundredth, as in a spreadsheet', () => {
  const grid = [
    ['Imponibile', 'IVA', 'Imposta'],
    ['200', '22%', '=A2*B2'],
    ['100', '12,5 %', '=SOMMA(B2:B3)']
  ]
  assert.deepEqual(cellResult(grid, 1, 2), { number: 44 })
  assert.deepEqual(cellResult(grid, 2, 2), { number: 0.345 })
})

test('a code is not a number: leading zeros and very long digits stay as written', () => {
  const grid = [['00123', '12345678901234567', '0,5', '=CONTA(A1:C1)']]
  assert.deepEqual(cellResult(grid, 0, 3), { number: 1 })
})

test('one comma after an operation in ARROTONDA could mean two things: an error, never a guess', () => {
  assert.deepEqual(value('=ARROTONDA(B2/3,2)'), { error: 'value' })
  assert.deepEqual(value('=ARROTONDA(B2/3;2)'), { number: 0.67 })
  assert.deepEqual(value('=ARROTONDA(C2,1)'), { number: 62.4 })
  assert.deepEqual(value('=ARROTONDA(2,5)'), { number: 3 })
  assert.deepEqual(value('=ROUND(B2/3,2)'), { number: 0.67 })
})
