import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cellNumber, isSheetFile, sheetColumns, sheetResults, type SheetFile } from '../src/shared/sheetSum'

const workbook: SheetFile = {
  name: 'spese.xlsx',
  cut: false,
  text: [
    'Foglio «2026»',
    'Spese di casa',
    'Data\tVoce\tImporto',
    '2026-11-03\tGasolio\t80.1',
    '2026-11-20\tSpesa\t45',
    '2026-12-02\tgasolio furgone\t90.2',
    '2026-12-05\tGasolio\tda chiedere',
    '\tTotale\t215.3'
  ].join('\n')
}

test('adds only the rows asked for, leaving out totals and words', () => {
  const [result] = sheetResults([workbook], { column: 'importo', operation: 'somma', contains: 'gasolio' })
  assert.deepEqual([result.value, result.rows, result.skipped, result.sheet], [170.3, 2, 1, '2026'])
  const [all] = sheetResults([workbook], { column: 'Importo', operation: 'somma', contains: '' })
  assert.deepEqual([all.value, all.totals], [215.3, 1])
})

test('a month is a word of the date, and the other operations work', () => {
  const ask = (operation: 'conta' | 'media' | 'massimo') =>
    sheetResults([workbook], { column: 'Importo', operation, contains: '2026-11' })[0].value
  assert.deepEqual([ask('conta'), ask('media'), ask('massimo')], [2, 62.55, 80.1])
})

test('a CSV written by hand reads Italian numbers', () => {
  const file = { name: 'note.csv', cut: false, text: 'Voce;Importo\nAffitto;"1.500"\nLuce;€ 84,30\n' }
  const [result] = sheetResults([file], { column: 'importo', operation: 'somma', contains: '' })
  assert.equal(result.value, 1584.3)
  assert.equal(cellNumber('1.5', false), 1.5)
  assert.equal(cellNumber('22%', true), null)
  assert.equal(cellNumber('2026-11-03', false), null)
})

test('hidden sheets and comments are not counted, and unknown columns list the ones there are', () => {
  const file = {
    name: 'a.xlsx',
    cut: false,
    text: 'Foglio «A»\nVoce\tImporto\nx\t1\nCommenti del foglio:\nB2: nota\n\nFoglio nascosto «B»\nVoce\tImporto\ny\t9'
  }
  assert.equal(sheetResults([file], { column: 'Importo', operation: 'somma', contains: '' }).length, 1)
  assert.deepEqual(sheetResults([file], { column: 'Prezzo', operation: 'somma', contains: '' }), [])
  assert.equal(sheetColumns([file]), '«a.xlsx», foglio «A»: Voce | Importo')
  assert.equal(isSheetFile('contratto.pdf', 'testo'), false)
})

test('a month finds the dates of a bank CSV too', () => {
  const file = { name: 'banca.csv', cut: false, text: 'Data;Importo\n15/11/2026;10\n02/12/2026;5\n' }
  const [result] = sheetResults([file], { column: 'importo', operation: 'somma', contains: '2026-11' })
  assert.equal(result.value, 10)
})

const expenses: SheetFile = {
  name: 'conto.csv',
  cut: false,
  text: 'Data;Categoria;Importo\n03/11/2026;Auto;80,10\n20/11/2026;Casa;45\n02/12/2026;Auto;90,20\n05/12/2026;Casa;12,50\n;Totale;227,80\n'
}

test('«per» gives one result for each value of another column, in the order they first appear', () => {
  const [result] = sheetResults([expenses], { column: 'importo', operation: 'somma', contains: '', by: 'categoria' })
  assert.deepEqual(result.groups, [
    { name: 'Auto', value: 170.3, rows: 2 },
    { name: 'Casa', value: 57.5, rows: 2 }
  ])
  assert.equal(result.value, 227.8)
})

test('«per» a column of dates groups by month', () => {
  const [result] = sheetResults([expenses], { column: 'importo', operation: 'somma', contains: 'auto', by: 'data' })
  assert.deepEqual(result.groups, [
    { name: '2026-11', value: 80.1, rows: 1 },
    { name: '2026-12', value: 90.2, rows: 1 }
  ])
})

test('without «per», or with a column that is not there, there are no groups', () => {
  const [plainSum] = sheetResults([expenses], { column: 'importo', operation: 'somma', contains: '' })
  assert.equal(plainSum.groups, undefined)
  const [missing] = sheetResults([expenses], { column: 'importo', operation: 'somma', contains: '', by: 'reparto' })
  assert.equal(missing.groups, undefined)
  assert.equal(missing.byMissing, true)
})
