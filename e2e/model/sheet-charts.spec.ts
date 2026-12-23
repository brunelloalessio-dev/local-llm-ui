// Five invented sheets with the real model: every chart must come from the rows of the sheet, and none may be left as
// the model wrote it.
import { expect, test } from '../app'
import type { SheetChart } from '../../src/shared/sheetChart'
import { ask, attach, newChat, realSettings } from './real'

const csv = (name: string, lines: string[]) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(lines.join('\n')) })

const SHEETS = [
  {
    file: csv('banca.csv', [
      'Data;Voce;Importo',
      '05/12/2026;Luce;-80,00',
      '09/11/2026;Spesa;-37,50',
      '03/11/2026;Gas;-62,50'
    ]),
    ask: 'Fammi il grafico delle spese per mese',
    bars: [
      ['2026-11', -100],
      ['2026-12', -80]
    ]
  },
  {
    file: csv('casa.csv', ['Categoria;Importo', 'Cibo;12,30', 'Auto;50', 'Cibo;7,70', 'Totale;70']),
    ask: 'Un grafico di quanto ho speso per categoria',
    bars: [
      ['Cibo', 20],
      ['Auto', 50]
    ]
  },
  {
    file: csv('ore.csv', ['Chi,Ore', 'Anna,3', 'Bruno,4.5', 'Anna,2', 'Bruno,da chiedere']),
    ask: 'Grafico della media delle ore per persona',
    bars: [
      ['Anna', 2.5],
      ['Bruno', 4.5]
    ]
  },
  {
    file: csv('ordini.csv', ['Cliente;Totale fattura', 'Rossi;€ 1.200,00', 'Verdi;€ 300,00', 'Rossi;€ 1,50']),
    ask: 'Mostrami in un grafico il fatturato per cliente',
    bars: [
      ['Rossi', 1201.5],
      ['Verdi', 300]
    ]
  },
  {
    file: csv('viaggi.csv', ['Mezzo;Chilometri', 'Treno;320', 'Auto;45,5', 'Treno;80']),
    ask: 'Fai un grafico dei chilometri per mezzo',
    bars: [
      ['Treno', 400],
      ['Auto', 45.5]
    ]
  }
]

test.use({ extra: { settings: realSettings() } })

test('103: every bar of the five sheets is a value of the sheet', async ({ fioca }) => {
  test.setTimeout(1_800_000)
  const { window } = fioca
  let good = 0
  for (const [index, sheet] of SHEETS.entries()) {
    await newChat(window)
    await attach(window, 'Documento', [sheet.file])
    await expect(window.getByText(sheet.file.name)).toBeVisible()
    const answer = await ask(window, sheet.ask)
    const charts = (answer.sheetCharts ?? []) as SheetChart[]
    const bars = charts.at(-1)?.points.map(({ name, value }) => [name, value]) ?? []
    const right = JSON.stringify(bars) === JSON.stringify(sheet.bars) && !answer.content.includes('```grafico')
    if (right) good++
    console.log(`SHEET ${index + 1} ${right ? 'ok' : 'WRONG'} ${JSON.stringify(bars)}`)
  }
  console.log(`SHEETS ${good}/${SHEETS.length}`)
  expect(good).toBe(SHEETS.length)
})
