import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sheetChartFrom, sheetChartsOf, sheetChartCode } from '../src/shared/sheetChart'
import { parseChart } from '../src/shared/chart'
import { CHART_POINTS_MAX, SHEET_CHART_ROWS_MAX } from '../src/shared/limits'
import type { SheetFile, SheetQuestion } from '../src/shared/sheetSum'

const file = (lines: string[]): SheetFile => ({ name: 'spese.csv', cut: false, text: lines.join('\n') })
const byMonth: SheetQuestion = { column: 'Importo', operation: 'somma', contains: '', by: 'Data' }

test('the values are those of the sheet, months in order, with the rows of each', () => {
  const [chart] = sheetChartsOf(
    [file(['Data;Voce;Importo', '05/12/2026;Luce;80', '03/11/2026;Gasolio;62,50', '09/11/2026;Spesa;37,50'])],
    byMonth,
    'barre'
  )
  assert.deepEqual(
    chart.points.map(({ name, value, rows }) => [name, value, rows]),
    [
      ['2026-11', 100, 2],
      ['2026-12', 80, 1]
    ]
  )
  assert.equal(chart.counted, 3)
  assert.equal(chart.column, 'Importo')
  assert.deepEqual(chart.points[0].lines, ['03/11/2026 · Gasolio · 62,50', '09/11/2026 · Spesa · 37,50'])
})

test('without «per», or without that column, there is nothing to draw', () => {
  const files = [file(['Voce;Importo', 'Luce;80'])]
  assert.deepEqual(sheetChartsOf(files, { column: 'Importo', operation: 'somma', contains: '' }, 'barre'), [])
  assert.deepEqual(sheetChartsOf(files, { ...byMonth, by: 'Data' }, 'barre'), [])
})

test('too many values keep the largest ones and say how many are left out', () => {
  const rows = Array.from({ length: 30 }, (_, n) => `voce ${n};${n + 1}`)
  const [chart] = sheetChartsOf([file(['Voce;Importo', ...rows])], { ...byMonth, by: 'Voce' }, 'barre')
  assert.equal(chart.points.length, CHART_POINTS_MAX)
  assert.equal(chart.left, 30 - CHART_POINTS_MAX)
  assert.equal(chart.points[0].name, 'voce 6')
})

test('the rows kept stop at their limit, while the values count every row', () => {
  const rows = Array.from({ length: SHEET_CHART_ROWS_MAX + 5 }, () => 'a;1')
  const [chart] = sheetChartsOf([file(['Voce;Importo', ...rows])], { ...byMonth, by: 'Voce' }, 'barre')
  assert.equal(chart.points[0].value, SHEET_CHART_ROWS_MAX + 5)
  assert.equal(chart.points[0].rows, SHEET_CHART_ROWS_MAX + 5)
  assert.equal(chart.points[0].lines.length, SHEET_CHART_ROWS_MAX)
})

test('a ring needs only positive values, otherwise it is drawn as bars', () => {
  const [chart] = sheetChartsOf([file(['Voce;Importo', 'a;-4', 'b;-6'])], { ...byMonth, by: 'Voce' }, 'torta')
  assert.equal(chart.kind, 'barre')
})

test('the chart reads as a «grafico» block, and a saved one is checked', () => {
  const [chart] = sheetChartsOf([file(['Voce;Importo', 'a;4', 'b;6'])], { ...byMonth, by: 'Voce' }, 'torta')
  const block = parseChart(sheetChartCode(chart, 'Importo per Voce'))
  assert.deepEqual(block?.points, [
    { name: 'a', value: 4 },
    { name: 'b', value: 6 }
  ])
  assert.deepEqual(sheetChartFrom(JSON.parse(JSON.stringify(chart))), chart)
  assert.equal(sheetChartFrom({ ...chart, points: [{ name: 'a', value: 'x', rows: 1, lines: [] }] }), undefined)
  assert.equal(sheetChartFrom(null), undefined)
})
