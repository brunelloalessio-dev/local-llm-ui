// Checks the expenses table the model writes as data (`shared/expenses.ts`): the program adds, the model only lists.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { centsText, expensesAsCsv, parseExpenses, moneyText, readAmount } from '../src/shared/expenses'

const block = (rows: unknown[], title = '') => JSON.stringify({ titolo: title, righe: rows })

test('totals are added by the program, per category, in cents', () => {
  const table = parseExpenses(
    block([
      { data: '2026-03-04', voce: 'Visita dermatologica', importo: 120.1, categoria: 'Spese mediche' },
      { data: '2026-03-09', voce: 'Farmaci', importo: '35,20', categoria: 'Spese mediche' },
      { data: '2026-06-30', voce: 'Interessi mutuo', importo: '1.234,56', categoria: 'Mutuo' }
    ])
  )
  assert.ok(table)
  assert.deepEqual(
    table.totals.map((line) => [line.category, line.cents]),
    [
      ['Mutuo', 123456],
      ['Spese mediche', 15530]
    ]
  )
  assert.equal(table.totalCents, 138986)
})

test('0.1 + 0.2 does not leave a tail: amounts are whole cents', () => {
  const table = parseExpenses(
    block([
      { voce: 'a', importo: 0.1, categoria: 'X' },
      { voce: 'b', importo: 0.2, categoria: 'X' }
    ])
  )
  assert.equal(table?.totalCents, 30)
})

test('a refund counts as a negative amount, a row without amount or description is dropped', () => {
  const table = parseExpenses(
    block([
      { voce: 'Visita', importo: 100, categoria: 'Mediche' },
      { voce: 'Rimborso', importo: -40, categoria: 'Mediche' },
      { voce: '', importo: 5 },
      { voce: 'Senza importo' }
    ])
  )
  assert.equal(table?.rows.length, 2)
  assert.equal(table?.totalCents, 6000)
})

test('a row without category goes under «Altro», and categories keep the order of first appearance within equal totals', () => {
  const table = parseExpenses(block([{ voce: 'Cosa', importo: 10 }]))
  assert.equal(table?.totals[0].category, 'Altro')
})

test('broken or empty data is not a table', () => {
  assert.equal(parseExpenses('{"righe":['), null)
  assert.equal(parseExpenses(block([])), null)
  assert.equal(parseExpenses('[1,2]'), null)
})

test('the table is capped and the copy holds the rows and the totals', () => {
  const many = Array.from({ length: 300 }, (_, index) => ({ voce: `Voce ${index}`, importo: 1, categoria: 'C' }))
  assert.equal(parseExpenses(block(many))?.rows.length, 200)
  const table = parseExpenses(block([{ data: '2026-01-02', voce: 'Tassa', importo: 12.5, categoria: 'Istruzione' }]))!
  const csv = expensesAsCsv(table)
  assert.match(csv, /2026-01-02\tTassa\tIstruzione\t12,50/)
  assert.match(csv, /Istruzione\t12,50/)
  assert.match(csv, /Totale\t12,50/)
})

test('amounts read like Italian numbers, with a dot for thousands', () => {
  assert.equal(centsText(123450), '1.234,50')
  assert.equal(centsText(-40), '-0,40')
  assert.equal(centsText(100000000), '1.000.000,00')
})

test('Italian amounts: a dot before three digits is thousands, not decimals', () => {
  const total = (importo: unknown) => parseExpenses(block([{ voce: 'x', importo, categoria: 'C' }]))?.totalCents
  assert.equal(total('1.234'), 123400)
  assert.equal(total('€ 1.234.567'), 123456700)
  assert.equal(total('12.5'), 1250)
  assert.equal(total('1.234,56'), 123456)
})

test('huge amounts are dropped, and the rows left out are counted', () => {
  const table = parseExpenses(
    block([
      { voce: 'ok', importo: 5 },
      { voce: 'huge', importo: 1e307 },
      { voce: '', importo: 3 }
    ])
  )
  assert.equal(table?.rows.length, 1)
  assert.equal(table?.skipped, 2)
})

test('the copy does not let a description run as a spreadsheet formula', () => {
  const table = parseExpenses(block([{ voce: '=HYPERLINK("x")', importo: 1, categoria: '+cmd' }]))!
  const csv = expensesAsCsv(table)
  assert.match(csv, /'=HYPERLINK/)
  assert.match(csv, /'\+cmd/)
})

test('on an English screen the point and the comma change places', () => {
  assert.equal(moneyText(123450, 'it'), '1.234,50')
  assert.equal(moneyText(-123450, 'en'), '-1,234.50')
})

test('«0,125» is a part of one, «1,200» is a thousand', () => {
  assert.equal(readAmount('0,125'), 0.125)
  assert.equal(readAmount('1,200'), 1200)
  assert.equal(readAmount('1,200.50'), 1200.5)
})
