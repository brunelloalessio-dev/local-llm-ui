// Sorting the tables of answers (`shared/tableSort.ts`): numbers, money, percentages and dates as such.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareCells, rowMatches } from '../src/shared/tableSort'

/** Sorts texts with the comparison, as a column would. */
const sorted = (cells: string[]) => [...cells].sort(compareCells)

test('numbers written the Italian or the English way sort by value, with money and percentages', () => {
  assert.deepEqual(sorted(['120,00 €', '18,90 €', '1.200,50 €', '62,40 €']), [
    '18,90 €',
    '62,40 €',
    '120,00 €',
    '1.200,50 €'
  ])
  assert.deepEqual(sorted(['$1,200.50', '$99', '$12.5']), ['$12.5', '$99', '$1,200.50'])
  assert.deepEqual(sorted(['15%', '-3%', '7,5%']), ['-3%', '7,5%', '15%'])
})

test('dates sort by day, written as 12/11/2026, 3/11/26 or 2026-10-28', () => {
  assert.deepEqual(sorted(['12/11/2026', '3/11/26', '2026-10-28']), ['2026-10-28', '3/11/26', '12/11/2026'])
})

test('words sort as a person reads them, and empty cells go last', () => {
  assert.deepEqual(sorted(['farmacia', 'Èlite', '', 'Banca', 'caffè']), ['Banca', 'caffè', 'Èlite', 'farmacia', ''])
  assert.deepEqual(sorted(['Voce 10', 'Voce 2']), ['Voce 2', 'Voce 10'])
})

test('a row matches the filter when every word is in one of its cells, ignoring case and accents', () => {
  assert.equal(rowMatches(['03/11/26', 'Farmacia', '18,90 €'], 'farm'), true)
  assert.equal(rowMatches(['03/11/26', 'Farmacia', '18,90 €'], 'farmacia 18,90'), true)
  assert.equal(rowMatches(['03/11/26', 'Farmacia', '18,90 €'], 'gasolio'), false)
  assert.equal(rowMatches(['Caffè'], 'caffe'), true)
  assert.equal(rowMatches(['x'], '  '), true)
})
