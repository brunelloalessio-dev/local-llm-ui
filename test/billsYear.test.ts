// What the next twelve months of a supply should cost (`shared/billsYear.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Bill } from '../src/shared/bills'
import { billsForModel, billsFrom, compareBills } from '../src/shared/billsCompare'
import { roundEuros, yearAhead } from '../src/shared/billsYear'

/** A bill of light. Money in euros. */
const bill = (from: string, to: string, use: number, total: number, fixed?: number): Bill => ({
  kind: 'light',
  firm: 'Luce Viva',
  document: `${from}.pdf`,
  period: { from, to, page: 1 },
  use: { amount: use, unit: 'kWh', page: 1 },
  total: { cents: total * 100, page: 1 },
  ...(fixed !== undefined && { fixed: { cents: fixed * 100, page: 1 } })
})

const NOW = new Date(2027, 0, 20)

/** Six bills of 2026; the price of a kWh goes from 0,20 to 0,30, the fixed part is 20 euros every time. */
const YEAR = [
  bill('2026-01-01', '2026-02-28', 400, 100, 20),
  bill('2026-03-01', '2026-04-30', 300, 80, 20),
  bill('2026-05-01', '2026-06-30', 200, 60, 20),
  bill('2026-07-01', '2026-08-31', 500, 120, 20),
  bill('2026-09-01', '2026-10-31', 300, 80, 20),
  bill('2026-11-01', '2026-12-31', 300, 110, 20)
]

test('a year of bills gives the same use at the price of the last one, and names them', () => {
  const year = yearAhead(YEAR, NOW)
  assert.ok(year && 'cents' in year)
  // 2.000 kWh at 0,30, and 20 euros of fixed part every 61 days.
  assert.equal(year.cents, Math.round(200_000 * 0.3 + (2000 / 61) * 365))
  assert.equal(roundEuros(year.cents), 720)
  assert.deepEqual([year.from, year.to, year.documents.length], ['2026-01-01', '2026-12-31', 6])
})

test('older bills do not count twice, and the order does not matter', () => {
  const older = bill('2025-11-01', '2025-12-31', 900, 300, 20)
  assert.deepEqual(yearAhead([older, ...YEAR].reverse(), NOW), yearAhead(YEAR, NOW))
})

test('with part of a year it says how many months are missing, and never guesses', () => {
  assert.deepEqual(yearAhead(YEAR.slice(2), NOW), { missing: 4 })
  assert.deepEqual(yearAhead(YEAR.slice(5), NOW), { missing: 10 })
  // A hole in the middle is missing too.
  assert.deepEqual(yearAhead([...YEAR.slice(0, 2), ...YEAR.slice(3)], NOW), { missing: 2 })
  const { use: _use, ...bare } = YEAR[0]
  assert.equal(yearAhead([bare], NOW), null)
})

test('a settlement counts for what was used, not for what it costs', () => {
  const settled = { ...YEAR[5], total: { cents: 90_000, page: 1 }, settled: true as const }
  const year = yearAhead([...YEAR.slice(0, 5), settled], NOW)
  assert.ok(year && 'cents' in year)
  // The price is that of the bill before: 0,20.
  assert.equal(year.cents, Math.round(200_000 * 0.2 + (2000 / 61) * 365))
})

test('the bills of two houses are not one year', () => {
  const other = YEAR.map((one) => ({ ...one, document: `mare-${one.document}` }))
  assert.deepEqual(yearAhead([...YEAR, ...other], NOW), { mixed: true })
})

test('the card keeps it, and the model gets it already worked out', () => {
  const found = compareBills(YEAR, NOW)!
  assert.deepEqual(billsFrom(JSON.parse(JSON.stringify(found)), NOW), found)
  assert.match(billsForModel(found), /prossimi 12 mesi.*circa 720 euro/)
  assert.match(billsForModel(compareBills(YEAR.slice(2), NOW)!), /servono altri 4 mesi/)
})

test('bills that share the day they meet on are of one house, and a settlement of the whole year too', () => {
  const months = Array.from({ length: 12 }, (_, at) => {
    const first = (month: number) => new Date(Date.UTC(2026, month, 1)).toISOString().slice(0, 10)
    return bill(first(at), first(at + 1), 100, 30, 10)
  })
  const year = yearAhead(months, NOW)
  assert.ok(year && 'cents' in year)
  const whole = { ...bill('2026-01-01', '2026-12-31', 2000, 50), document: 'conguaglio', settled: true as const }
  assert.deepEqual(yearAhead([...YEAR, whole], NOW), yearAhead(YEAR, NOW))
})

test('bills of long ago say nothing of the year to come', () => {
  assert.deepEqual(yearAhead(YEAR, new Date(2028, 5, 1)), { old: '2026-12-31' })
})
