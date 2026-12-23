// The ledger of what was spent and bought, from the papers of every project (`shared/ledger.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FactKind } from '../src/shared/documentFacts'
import {
  ledgerGrid,
  ledgerLines,
  ledgerThings,
  ledgerYear,
  ledgerYears,
  type LedgerDocument
} from '../src/shared/ledger'

const NOW = new Date(2026, 11, 23)
/** A document of a project with the sums read in it: what, euros, day. */
const doc = (name: string, kind: FactKind, sums: [string, number, string][], project = 'Casa'): LedgerDocument => ({
  projectId: project.toLowerCase(),
  project,
  name,
  facts: {
    kind,
    days: [],
    people: [],
    sums: sums.map(([what, euros, day]) => ({ what, cents: Math.round(euros * 100), day, page: 1 }))
  }
})
const DOCS = [
  doc('lavatrice', 'receipt', [['Lavatrice', 449, '2026-03-12']]),
  doc('luce-gen.pdf', 'bill', [['Totale', 94.2, '2026-03-30']]),
  doc('polizza.pdf', 'policy', [['Premio', 610, '2026-06-01']], 'Auto'),
  doc('gomme.txt', 'receipt', [['Gomme', 320.5, '2025-11-04']], 'Auto'),
  doc('gas.pdf', 'bill', [['Gas', 71, '2027-01-15']]),
  doc('appunti.txt', 'other', [['Idraulico', 80, '']]),
  { projectId: 'casa', project: 'Casa', name: 'nuovo.pdf', money: true as const }
]
const year = (docs = DOCS, filter = {}) => ledgerYear(ledgerLines(docs, NOW), { year: 2026, ...filter })

test('the total is the sum of the lines shown, whatever is chosen', () => {
  for (const filter of [
    {},
    { month: 3 },
    { category: 'bills' as const },
    { month: 6, category: 'shopping' as const }
  ]) {
    const { rows, cents } = year(DOCS, filter)
    assert.equal(
      cents,
      rows.reduce((sum, row) => sum + row.cents, 0)
    )
    assert.ok(rows.every(({ out, day }) => !out && day.startsWith('2026-')))
  }
  assert.equal(year().cents, 44_900 + 9_420 + 61_000)
  assert.deepEqual(
    year()
      .months.map((cents, index) => (cents ? index + 1 : 0))
      .filter(Boolean),
    [3, 6]
  )
  assert.equal(
    year().months.reduce((sum, cents) => sum + cents, 0),
    year().cents
  )
  assert.deepEqual(year().categories, ['bills', 'shopping', 'insurance'])
  // A vague word gives way to the name of the paper.
  assert.equal(year().rows.at(-1)?.what, 'Lavatrice')
  assert.ok(year().rows.some(({ what }) => what === 'Luce gen'))
})

test('what has no day, or is still to pay, is said and not added', () => {
  assert.deepEqual(
    year().out.map(({ what, out }) => [what, out]),
    [['Idraulico', 'undated']]
  )
  const next = ledgerYear(ledgerLines(DOCS, NOW), { year: 2027 })
  assert.equal(next.cents, 0)
  assert.deepEqual(
    next.out.map(({ out }) => out),
    ['later', 'undated']
  )
  assert.deepEqual(ledgerYears(ledgerLines(DOCS, NOW), NOW), [2027, 2026, 2025])
})

test('nothing counts twice: the photo and the file, the bill and its receipt, one paper that repeats itself', () => {
  const copy = doc('scontrino foto', 'receipt', [['Lavatrice Bosch', 449, '2026-03-12']], 'Auto')
  const paid = doc('ricevuta luce', 'receipt', [['Pagamento', 94.2, '2026-03-28']])
  const twice = doc('gomme-fattura', 'receipt', [
    ['Gomme', 200, '2026-05-05'],
    ['Totale', 200, '2026-05-05']
  ])
  const { cents, out } = year([...DOCS, copy, paid, twice])
  assert.equal(cents, year().cents + 20_000)
  assert.deepEqual(
    out
      .filter((line) => line.out === 'double')
      .map(({ twin }) => twin)
      .sort(),
    ['gomme-fattura', 'ricevuta luce', 'scontrino foto']
  )
})

test('the same amount every month is not a double', () => {
  const phone = ['01', '02', '03', '04'].map((month) =>
    doc(`telefono-${month}`, 'bill', [['Telefono', 9.99, `2026-${month}-05`]])
  )
  assert.equal(year(phone).cents, 4 * 999)
  // Neither are two coffees of two days.
  const coffee = ['05', '06'].map((day) => doc(`bar-${day}`, 'receipt', [['Bar', 1.2, `2026-02-${day}`]]))
  assert.equal(year(coffee).cents, 240)
})

test('two bills of the same amount are two, unless they are the same one kept twice', () => {
  const light = doc('luce.pdf', 'bill', [['Luce', 58, '2026-03-10']])
  const water = doc('acqua.pdf', 'bill', [['Acqua', 58, '2026-03-25']])
  assert.equal(year([light, water]).cents, 11_600)
  const photo = doc('foto', 'bill', [['Bolletta della luce', 58, '2026-03-25']])
  assert.equal(year([light, photo]).cents, 5800)
  // A policy and its receipt, some days apart, are one payment.
  const policy = doc('polizza', 'policy', [['Premio casa', 412, '2026-03-01']])
  const paid = doc('ricevuta', 'receipt', [['Assicurazione', 412, '2026-02-27']])
  assert.equal(year([policy, paid]).cents, 41_200)
})

test('a receipt already there wins over the bill still to pay', () => {
  const docs = [
    doc('gas.pdf', 'bill', [['Gas', 71, '2027-01-05']]),
    doc('bonifico', 'receipt', [['Gas', 71, '2026-12-20']])
  ]
  assert.equal(year(docs).cents, 7100)
  assert.deepEqual(
    ledgerYear(ledgerLines(docs, NOW), { year: 2027 }).out.map(({ out }) => out),
    ['double']
  )
})

test('the things bought keep their warranty, each once, and the grid has the lines on screen', () => {
  const bought = { ...DOCS[0], warranty: { bought: '2026-03-12', end: '2028-03-12' } }
  const again = { ...bought, name: 'lavatrice 2', projectId: 'auto' }
  assert.deepEqual(ledgerThings([bought, again, ...DOCS.slice(1)]), [
    {
      projectId: 'casa',
      project: 'Casa',
      document: 'lavatrice',
      what: 'Lavatrice',
      cents: 44_900,
      bought: '2026-03-12',
      end: '2028-03-12'
    }
  ])
  const words = {
    head: ['Giorno', 'Cosa', 'Categoria', 'Progetto', 'Euro', 'Documento'],
    categories: { bills: 'Bollette', shopping: 'Acquisti', insurance: 'Assicurazioni', other: 'Altro' }
  }
  assert.deepEqual(ledgerGrid(year(DOCS, { month: 3, category: 'shopping' }).rows, words)[1], [
    '12/03/2026',
    'Lavatrice',
    'Acquisti',
    'Casa',
    '449,00',
    'lavatrice'
  ])
})
