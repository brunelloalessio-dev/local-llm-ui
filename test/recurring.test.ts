// The spending that comes back in a bank statement: found, counted and added up by the program.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recurringFrom, recurringGrid, recurringIn, recurringNote } from '../src/shared/recurring'
import { ENGLISH, SIGNED, TWO_COLUMNS } from './statements'

const read = (name: string, text: string) => recurringIn([{ name, text, cut: false }])

test('income and spending in two columns, under the lines of the bank', () => {
  const found = read('estratto.csv', TWO_COLUMNS)
  assert.deepEqual(
    found?.rows.map(({ name, every, average, last, yearly }) => [name, every, average, last, yearly]),
    [
      ['Energia Chiara', 2, 12313, '2026-11-04', 73878],
      ['Palestra Corpo Libero', 1, 3900, '2026-12-01', 46800]
    ]
  )
  assert.equal(found?.yearly, 120678)
  assert.equal(found?.from, '2026-07-01')
  assert.equal(found?.to, '2026-12-27')
  // The bills went up; the gym did not.
  assert.deepEqual(found?.rows[0].rise, { from: 10810, to: 13990 })
  assert.equal(found?.rows[1].rise, undefined)
})

test('one signed amount from an Excel file: a rise, a yearly charge, and one that ended', () => {
  const found = read('movimenti.xlsx', SIGNED)
  assert.deepEqual(
    found?.rows.map(({ name, every, ended }) => [name, every, ended === true]),
    [
      ['Assicurazione Sicura Polizza Auto', 12, false],
      ['Cinecasa.example Abbonamento', 1, false],
      ['Rivista Mensile', 1, true]
    ]
  )
  const film = found?.rows[1]
  assert.deepEqual(film?.rise, { from: 999, to: 1299 })
  // What it costs from now on is the price of today, not the mean of the old ones.
  assert.equal(film?.yearly, 1299 * 12)
  // One that ended is told, and costs nothing more.
  assert.equal(found?.yearly, 41200 + 1299 * 12)
})

test('commas between the columns, English words and short years', () => {
  const found = read('statement.csv', ENGLISH)
  assert.deepEqual(
    found?.rows.map(({ name, every, average }) => [name, every, average]),
    [['Cloud Storage Ltd', 1, 299]]
  )
})

test('the model is told to ask the program, only when something comes back', () => {
  assert.match(recurringNote([{ nome: 'a.csv', testo: ENGLISH }]), /somma_colonne con operazione «ricorrenti»/)
  assert.equal(recurringNote([{ nome: 'a.csv', testo: 'Nome;Quantità\nMele;3' }]), '')
  assert.equal(recurringNote([]), '')
})

test('nothing is guessed from another sheet, from two charges or from irregular ones', () => {
  assert.equal(read('spesa.csv', 'Nome;Quantità\nMele;3\nPere;4'), null)
  const two = 'Data;Descrizione;Importo\n01/11/2026;Palestra Uno;-30\n01/12/2026;Palestra Uno;-30'
  assert.deepEqual(read('a.csv', two)?.rows, [])
  const irregular = ['02/10', '09/10', '25/11', '27/11', '20/12'].map((day) => `${day}/2026;Bar Sport;-3,50`)
  assert.deepEqual(read('b.csv', ['Data;Descrizione;Importo', ...irregular].join('\n'))?.rows, [])
})

test('two subscriptions of the same shop are told apart by their amount', () => {
  const lines = ['10', '11', '12'].flatMap((month) => [
    `05/${month}/2026;Mela Store;-2,99`,
    `19/${month}/2026;Mela Store;-10,99`
  ])
  const found = read('c.csv', ['Data;Descrizione;Importo', ...lines].join('\n'))
  assert.deepEqual(
    found?.rows.map(({ average }) => average),
    [1099, 299]
  )
})

test('the grid is plain cells with a total, and a saved card is checked', () => {
  const found = read('estratto.csv', TWO_COLUMNS)!
  const grid = recurringGrid(found, {
    name: 'Chi',
    every: 'Ogni',
    average: 'Medio',
    last: 'Ultimo',
    yearly: 'Anno',
    total: 'Totale',
    months: (n) => `${n} m`,
    ended: 'finita'
  })
  assert.deepEqual(grid[1], ['Energia Chiara', '2 m', '123,13', '04/11/2026', '738,78'])
  assert.deepEqual(grid.at(-1), ['Totale', '', '', '', '1.206,78'])
  assert.deepEqual(recurringFrom(JSON.parse(JSON.stringify(found))), found)
  for (const bad of [null, {}, { ...found, rows: [{ name: 'x' }] }, { ...found, yearly: 'x' }])
    assert.equal(recurringFrom(bad), undefined)
})

test('the list of a card with a refund, and a heading «Data addebito»', () => {
  const card = ['07', '08', '09', '10', '11', '12'].flatMap((month) => [
    `03/${month}/2026;Cloud Uno;4,99`,
    `1${month[1]}/${month}/2026;Bar ${month};3,00`
  ])
  const refunded = read(
    'carta.csv',
    ['Data;Esercente;Importo', ...card, '20/12/2026;Negozio, storno;-25,00'].join('\n')
  )
  assert.deepEqual(
    refunded?.rows.map(({ name }) => name),
    ['Cloud Uno']
  )
  const dated = ['10', '11', '12'].map((month) => `03/${month}/2026;Palestra Uno;-30,00`)
  assert.equal(read('a.csv', ['Data addebito;Descrizione;Importo', ...dated].join('\n'))?.rows[0]?.average, 3000)
})
