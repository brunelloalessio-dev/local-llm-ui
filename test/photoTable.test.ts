// A table photographed that becomes a sheet (`shared/photoTable.ts`, `shared/sheetMarks.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { PaperLine } from '../src/shared/paperLines'
import {
  asksTable,
  checkedTable,
  numbersIn,
  photoTableFrom,
  tableGrid,
  tableRead,
  twiceTable
} from '../src/shared/photoTable'
import { marksAfter, marksLeft, marksOf, reshaped } from '../src/shared/sheetMarks'
import { addLine, removeLine, sortByColumn } from '../src/shared/sheetShape'

const ROWS = [
  ['Nome', 'Ore', 'Euro'],
  ['Anna', '12', '96,00'],
  ['Luca', '17', '136,00'],
  ['Sara', '9', '72,50']
]
/** The photo of a table: each cell a piece, the whole a little turned. */
const photo = (rows: string[][], slope = 0.035): PaperLine[][] => [
  rows.flatMap((row, r) =>
    row.flatMap((text, c): PaperLine[] =>
      text ? [{ text, box: [0.1 + c * 0.3, 0.1 + r * 0.05 + slope * (0.1 + c * 0.3), 0.12, 0.025] }] : []
    )
  )
]
const read = (rows: string[][]) => tableRead({ titolo: 'Turni', righe: rows })!
const changed = (r: number, c: number, cell: string) =>
  ROWS.map((row, i) => row.map((old, j) => (i === r && j === c ? cell : old)))

test('numbers are the same however they are written, and a lost comma is another number', () => {
  assert.deepEqual(numbersIn('3 kg a 1.204,50 €'), ['3', '1204.50'])
  assert.deepEqual([numbersIn('1204.50'), numbersIn('12,5'), numbersIn('1250')], [['1204.50'], ['12.5'], ['1250']])
  assert.deepEqual(numbersIn('-12,00'), ['-12.00'])
  // «1,250» kg is not «1250», nor «1.250»: which one it is, only the person knows.
  assert.equal(new Set([...numbersIn('1,250'), ...numbersIn('1.250'), ...numbersIn('1250')]).size, 3)
  assert.deepEqual(numbersIn('8:30-12:00'), ['8:30', '12:00'])
})

test('a table read right has nothing to check, even on a photo that is not straight', () => {
  for (const slope of [0, 0.035, -0.05]) assert.deepEqual(checkedTable(read(ROWS), photo(ROWS, slope)).doubts, [])
})

test('a wrong number is always in doubt: a digit, a comma, two cells swapped', () => {
  assert.deepEqual(checkedTable(read(changed(2, 1, '12')), photo(ROWS)).doubts, [[2, 1]])
  assert.deepEqual(checkedTable(read(changed(3, 2, '7250')), photo(ROWS)).doubts, [[3, 2]])
  const swapped = ROWS.map((row, r) => (r === 2 ? ['Luca', '136,00', '17'] : row))
  assert.deepEqual(checkedTable(read(swapped), photo(ROWS)).doubts, [
    [2, 1],
    [2, 2]
  ])
  // The right number on the line of someone else is wrong too.
  const crossed = ROWS.map((row, r) => (r === 1 ? ['Anna', '17', '96,00'] : r === 2 ? ['Luca', '12', '136,00'] : row))
  assert.deepEqual(checkedTable(read(crossed), photo(ROWS)).doubts, [
    [1, 1],
    [2, 1]
  ])
})

test('a number the Mac does not read is in doubt, and so is a cell left empty beside one it does', () => {
  assert.deepEqual(checkedTable(read(ROWS), photo(changed(3, 1, ''))).doubts, [[3, 1]])
  assert.deepEqual(checkedTable(read(changed(3, 1, '')), photo(ROWS)).doubts, [[3, 1]])
})

test('a comma lost before three figures, and a dash in place of a number, are in doubt', () => {
  const there = changed(1, 2, '1,789')
  assert.deepEqual(checkedTable(read(changed(1, 2, '1789')), photo(there)).doubts, [[1, 2]])
  assert.deepEqual(checkedTable(read(changed(1, 2, '-')), photo(ROWS)).doubts, [[1, 2]])
})

test('a line of the photo that is not in the table is said', () => {
  assert.equal(checkedTable(read(ROWS.slice(0, 3)), photo(ROWS)).missing, true)
  const dated = [['Turni', 'dal 12/03/2026', ''], ...ROWS]
  assert.equal(checkedTable(read(ROWS), photo(dated)).missing, undefined)
  const short = ROWS.filter((_, r) => r !== 2)
  assert.equal(checkedTable(read(short), photo(ROWS)).missing, true)
  assert.equal(checkedTable(read(ROWS), photo(ROWS)).missing, undefined)
})

test('without the Mac the model looks twice, by rows and by columns', () => {
  const columns = (rows: string[][]) => tableRead({ colonne: rows[0].map((_, c) => rows.map((row) => row[c])) })
  assert.deepEqual(twiceTable(read(ROWS), columns(ROWS)).doubts, [])
  assert.deepEqual(twiceTable(read(ROWS), columns(changed(2, 1, '11'))).doubts, [[2, 1]])
  // Another shape, or no second look: every number is to check.
  assert.equal(twiceTable(read(ROWS), columns(ROWS.slice(1))).doubts.length, 6)
  assert.equal(twiceTable(read(ROWS), null).doubts.length, 6)
})

test('what is not a table is not one, and a saved card is checked', () => {
  assert.equal(tableRead({ righe: [['una riga', 'sola']] }), null)
  assert.equal(tableRead({ righe: [['a'], ['b']] }), null)
  assert.equal(tableRead(null), null)
  const card = checkedTable(read(changed(2, 1, '12')), photo(ROWS))
  assert.deepEqual(photoTableFrom(JSON.parse(JSON.stringify(card))), card)
  assert.deepEqual(photoTableFrom({ ...card, doubts: [[99, 0], 'x'] })?.doubts, [])
  assert.equal(photoTableFrom({ rows: 'x' }), undefined)
  assert.deepEqual(
    tableGrid({
      ...card,
      rows: [
        ['=1+1', '-5,00'],
        ['-ciao', '+39']
      ]
    }),
    [
      ["'=1+1", '-5,00'],
      ["'-ciao", "'+39"]
    ]
  )
})

test('the words beside a photo that ask for a sheet', () => {
  for (const text of [
    'Trasforma questa foto in una tabella',
    'Copia i turni in un foglio',
    'turn this into a spreadsheet'
  ])
    assert.equal(asksTable(text), true, text)
  for (const text of ['Cosa c’è sul tavolo?', 'Copia questo testo', 'Fai una tabella dei pro e dei contro'])
    assert.equal(asksTable(text), false, text)
})

test('the marks follow their cells when lines are added, taken away and sorted, and go once written', () => {
  const marks = marksOf(ROWS, [[2, 1]])
  const at = (grid?: string[][]) => grid?.flatMap((row, r) => row.flatMap((mark, c) => (mark ? [`${r}:${c}`] : [])))
  const after = (change: (grid: string[][]) => string[][], line: 'row' | 'column') =>
    at(reshaped(ROWS, marks, change, line).marks)
  assert.deepEqual(
    after((grid) => addLine(grid, 'row', 1), 'row'),
    ['3:1']
  )
  assert.deepEqual(
    after((grid) => removeLine(grid, 'row', 1), 'row'),
    ['1:1']
  )
  assert.deepEqual(
    after((grid) => addLine(grid, 'column', 0), 'column'),
    ['2:2']
  )
  assert.deepEqual(
    after((grid) => removeLine(grid, 'column', 1), 'column'),
    []
  )
  // By name from the last: Sara, Luca, Anna. By euros: Sara, Anna, Luca.
  assert.deepEqual(
    after((grid) => sortByColumn(grid, 0, 'down'), 'row'),
    ['2:1']
  )
  assert.deepEqual(
    after((grid) => sortByColumn(grid, 2, 'up'), 'row'),
    ['3:1']
  )
  assert.equal(marksLeft(marksAfter(marks, ROWS, changed(2, 1, '18'))), 0)
  assert.equal(marksLeft(marksAfter(marks, ROWS, changed(1, 1, '18'))), 1)
})
