// Rows and columns added, taken away and sorted in the sheet (`shared/sheetShape.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SHEET_COLUMNS_MAX, SHEET_ROWS_MAX } from '../src/shared/limits'
import { cellResult } from '../src/shared/sheetFormula'
import { addLine, removeLine, sortByColumn } from '../src/shared/sheetShape'

const GRID = [
  ['Voce', 'Euro', 'Doppio'],
  ['Luce', '40', '=B2*2'],
  ['Gas', '100', '=B3*2'],
  ['Acqua', '9,50', '=B4*2'],
  ['Totale', '=SOMMA(B2:B4)', '=SOMMA(C2:C4)'],
  ['', '', '']
]

test('a new row moves the formulas below, and a range around it grows', () => {
  const grid = addLine(GRID, 'row', 2)
  assert.deepEqual(grid[2], ['', '', ''])
  assert.deepEqual(grid[3], ['Gas', '100', '=B4*2'])
  assert.deepEqual(grid[5], ['Totale', '=SOMMA(B2:B5)', '=SOMMA(C2:C5)'])
  assert.deepEqual(cellResult(grid, 5, 1), { number: 149.5 })
  // The sheet it started from is as it was: going back needs it.
  assert.equal(GRID[4][1], '=SOMMA(B2:B4)')
})

test('a new column moves the letters, dollars included, and leaves the texts alone', () => {
  const grid = addLine([['a', '=$A$1&"B2"', '=SE(A1="B1";B1;1)']], 'column', 1)
  assert.deepEqual(grid[0], ['a', '', '=$A$1&"B2"', '=SE(A1="B1";C1;1)'])
})

test('taking a row away shrinks the ranges, and a formula that read it says so', () => {
  const grid = removeLine(GRID, 'row', 3)
  assert.equal(grid[3][1], '=SOMMA(B2:B3)')
  assert.deepEqual(cellResult(grid, 3, 1), { number: 140 })
  const lost = removeLine([['1'], ['2'], ['=A1+A2']], 'row', 0)
  assert.deepEqual(lost, [['2'], ['=#RIF!+A1']])
  assert.deepEqual(cellResult(lost, 1, 0), { error: 'ref' })
  const gone = removeLine([['1', '=SOMMA(A1:A1)']], 'column', 0)
  assert.deepEqual(cellResult(gone, 0, 0), { error: 'ref' })
})

test('the last row or column stays, and a full sheet takes no more', () => {
  assert.deepEqual(removeLine([['a']], 'row', 0), [['a']])
  assert.deepEqual(removeLine([['a']], 'column', 0), [['a']])
  const tall = Array.from({ length: SHEET_ROWS_MAX }, () => ['x'])
  assert.equal(addLine(tall, 'row', 0), tall)
  const wide = [Array.from({ length: SHEET_COLUMNS_MAX }, () => 'x')]
  assert.equal(addLine(wide, 'column', 0), wide)
})

test('sorting moves whole rows with their formulas, and leaves heading and totals in place', () => {
  const up = sortByColumn(GRID, 1, 'up')
  assert.deepEqual(
    up.map((row) => row[0]),
    ['Voce', 'Acqua', 'Luce', 'Gas', 'Totale', '']
  )
  assert.deepEqual(up[1], ['Acqua', '9,50', '=B2*2'])
  assert.deepEqual(up[4], GRID[4])
  // By the value of a formula, downwards.
  assert.deepEqual(
    sortByColumn(GRID, 2, 'down').map((row) => row[0]),
    ['Voce', 'Gas', 'Luce', 'Acqua', 'Totale', '']
  )
  assert.deepEqual(
    sortByColumn(GRID, 0, 'up').map((row) => row[0]),
    ['Voce', 'Acqua', 'Gas', 'Luce', 'Totale', '']
  )
})

test('a rate fixed with dollars does not stop the sort, a total fixed with dollars does', () => {
  const grid = [
    ['Euro', 'Con IVA', '1,22'],
    ['30', '=A2*$C$1', ''],
    ['10', '=A3/SOMMA($A$2:$A$3)', ''],
    ['=SOMMA($A$2:$A$3)', '', '']
  ]
  const sorted = sortByColumn(grid, 0, 'up')
  assert.deepEqual(
    sorted.map((row) => row[0]),
    ['Euro', '10', '30', '=SOMMA($A$2:$A$3)']
  )
  assert.equal(sorted[2][1], '=A3*$C$1')
  // Already in order: nothing to take back.
  assert.equal(sortByColumn(sorted, 0, 'up'), sorted)
})

test('a day given by a formula is sorted among the written ones', () => {
  const grid = [['Scadenza'], ['20/12/2026'], ['=DATA.DIFF("x";1;"d")'], ['10/12/2026']]
  const dated = [
    ['Inizio', 'Scadenza'],
    ['01/12/2026', '20/12/2026'],
    ['05/12/2026', '=A3+7'],
    ['02/12/2026', '10/12/2026']
  ]
  assert.deepEqual(
    sortByColumn(dated, 1, 'up').map((row) => row[0]),
    ['Inizio', '02/12/2026', '05/12/2026', '01/12/2026']
  )
  // One that fails goes last.
  assert.equal(sortByColumn(grid, 0, 'up')[3][0].startsWith('=DATA'), true)
})
