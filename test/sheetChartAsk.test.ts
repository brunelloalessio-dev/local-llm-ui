import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Chart } from '../src/shared/chart'
import type { SheetChart } from '../src/shared/sheetChart'
import { sameBars, sheetAskArgs, sheetAskSchema, withoutWritten, writtenChart } from '../src/shared/sheetChartAsk'

const BLOCK = '```grafico\n{"tipo":"barre","dati":[{"nome":"Cibo","valore":19},{"nome":"Auto","valore":50}]}\n```'

const written = (names: string[], value = 2): Chart => ({
  kind: 'barre',
  title: '',
  points: names.map((name) => ({ name, value }))
})
const drawn = (names: string[]): SheetChart => ({
  kind: 'barre',
  column: 'Importo',
  by: 'Categoria',
  file: 'casa.csv',
  sheet: '',
  points: names.map((name) => ({ name, value: 2, rows: 1, lines: [] })),
  counted: names.length,
  skipped: 0
})

test('a chart written by hand is found, and taken out of the words around it', () => {
  const found = writtenChart(`Ecco le spese.\n\n${BLOCK}\n\nIl cibo costa meno.`)
  assert.equal(found?.chart.points.length, 2)
  assert.equal(withoutWritten(found!), 'Ecco le spese.\n\nIl cibo costa meno.')
})

test('a chart shown as an example, or one that cannot be drawn, is left alone', () => {
  assert.equal(writtenChart(`\`\`\`\`\n${BLOCK}\n\`\`\`\``), null)
  assert.equal(writtenChart('```grafico\nCibo 19\n```'), null)
  assert.equal(writtenChart('Nessun grafico.'), null)
})

test('the columns to choose from are those of the sheet', () => {
  const schema = sheetAskSchema([{ name: 'casa.csv', text: 'Categoria;Importo\nCibo;12', cut: false }])
  assert.deepEqual((schema.properties as any).per.enum, ['Categoria', 'Importo'])
  assert.deepEqual((schema.properties as any).file.enum, ['casa.csv'])
})

test('an answer that is not JSON asks for nothing', () => {
  assert.equal(sheetAskArgs('non so'), null)
  assert.equal(sheetAskArgs('```json\n{"colonna": "Importo"}\n```')?.colonna, 'Importo')
})

test('the chart of the sheet takes the place only of one with the same bars', () => {
  assert.ok(sameBars(written(['cibo', 'Auto']), drawn(['Cibo', 'Auto', 'Casa'])))
  assert.ok(!sameBars(written(['Nord', 'Sud', 'Centro']), drawn(['Cibo', 'Auto'])))
  assert.ok(!sameBars(written(['Cibo', 'Nord']), drawn(['Cibo', 'Auto'])))
  for (const months of [
    ['Novembre 2026', 'dic'],
    ['2026-11', '12/2026'],
    ['November', 'December']
  ])
    assert.ok(sameBars(written(months), drawn(['2026-11', '2026-12'])))
  assert.ok(!sameBars(written(['Gennaio', 'Febbraio']), drawn(['2026-11', '2026-12'])))
  assert.ok(!sameBars(written(['Nord', 'Sud', 'Centro']), drawn(['2026-11', '2026-12'])))
})

test('the same names with no value in common are a chart of something else', () => {
  // The income beside the spending, or the temperatures of the same months.
  assert.ok(!sameBars(written(['Novembre', 'Dicembre'], 14), drawn(['2026-11', '2026-12'])))
  // One right sum is enough: the others are what the sheet puts right. The sign is often dropped.
  const mixed = written(['Cibo', 'Auto'], -2)
  mixed.points[1].value = 99
  assert.ok(sameBars(mixed, drawn(['Cibo', 'Auto'])))
})
