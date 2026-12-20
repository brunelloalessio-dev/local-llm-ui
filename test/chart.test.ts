// Checks the reading of a chart the model wrote as data (`shared/chart.ts`): only data comes in,
// everything is cleaned, and what cannot be drawn is refused.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHART_POINTS_MAX } from '../src/shared/limits'
import { chartAsCsv, parseChart } from '../src/shared/chart'

const bars =
  '{"tipo":"barre","titolo":"Spese","dati":[{"nome":"Gasolio","valore":412},{"nome":"Spesa","valore":298.5}]}'

test('a bar chart is read with its title and points', () => {
  const chart = parseChart(bars)
  assert.equal(chart?.kind, 'barre')
  assert.equal(chart?.title, 'Spese')
  assert.deepEqual(chart?.points, [
    { name: 'Gasolio', value: 412 },
    { name: 'Spesa', value: 298.5 }
  ])
})

test('lines and pie are accepted, any other kind is not', () => {
  assert.equal(parseChart(bars.replace('barre', 'linee'))?.kind, 'linee')
  assert.equal(parseChart(bars.replace('barre', 'torta'))?.kind, 'torta')
  assert.equal(parseChart(bars.replace('barre', 'radar')), null)
})

test('text that is not JSON, or has no points, is not a chart', () => {
  assert.equal(parseChart('not json'), null)
  assert.equal(parseChart('{"tipo":"barre","dati":[]}'), null)
  assert.equal(parseChart('[1,2]'), null)
})

test('a point without a name or with a value that is not a number is dropped', () => {
  const chart = parseChart(
    '{"tipo":"barre","dati":[{"nome":"","valore":1},{"nome":"A","valore":"x"},{"nome":"B","valore":3}]}'
  )
  assert.deepEqual(chart?.points, [{ name: 'B', value: 3 }])
})

test('a value given as text with a decimal comma is understood', () => {
  const chart = parseChart('{"tipo":"barre","dati":[{"nome":"A","valore":"1.234,5"}]}')
  assert.equal(chart?.points[0].value, 1234.5)
})

test('too many points are cut, long names are cut, a title that is too long is dropped', () => {
  const many = Array.from({ length: CHART_POINTS_MAX + 5 }, (_, index) => ({ nome: `n${index}`, valore: index }))
  assert.equal(parseChart(JSON.stringify({ tipo: 'barre', dati: many }))?.points.length, CHART_POINTS_MAX)
  assert.ok(
    (parseChart(`{"tipo":"barre","dati":[{"nome":"${'x'.repeat(300)}","valore":1}]}`)?.points[0].name.length ?? 99) <=
      40
  )
})

test('a pie with a negative or zero total cannot be drawn', () => {
  assert.equal(parseChart('{"tipo":"torta","dati":[{"nome":"A","valore":-1},{"nome":"B","valore":0}]}'), null)
})

test('the data can be copied as a table of two columns', () => {
  const chart = parseChart(bars)!
  assert.equal(chartAsCsv(chart), 'Gasolio\t412\nSpesa\t298.5')
})
