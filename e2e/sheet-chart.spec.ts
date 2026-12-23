// The chart of a spreadsheet: the model names columns and kind, every value drawn is the one of the sheet.
import { devices, webkit } from '@playwright/test'
import * as XLSX from 'xlsx'
import { expect, skipNews, test } from './app'

/** A workbook of one sheet, as bytes. */
function workbook(rows: (string | number)[][]): Buffer {
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), '2026')
  return XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }) as Buffer
}

const csv = (lines: string[]) => Buffer.from(lines.join('\n'))

/** Five invented sheets, with what each bar of their chart must say, worked out by hand. */
const SHEETS = [
  {
    name: 'banca.csv',
    data: csv(['Data;Voce;Importo', '05/12/2026;Luce;-80,00', '09/11/2026;Spesa;-37,50', '03/11/2026;Gas;-62,50']),
    args: { colonna: 'Importo', operazione: 'somma', per: 'Data' },
    bars: [
      ['nov 2026', '-100'],
      ['dic 2026', '-80']
    ]
  },
  {
    name: 'casa.csv',
    data: csv(['Categoria;Importo', 'Cibo;12,30', 'Auto;50', 'Cibo;7,70', 'Totale;70']),
    args: { colonna: 'Importo', operazione: 'somma', per: 'Categoria' },
    bars: [
      ['Cibo', '20'],
      ['Auto', '50']
    ]
  },
  {
    name: 'ore.csv',
    data: csv(['Chi,Ore', 'Anna,3', 'Bruno,4.5', 'Anna,2', 'Bruno,da chiedere']),
    args: { colonna: 'Ore', operazione: 'media', per: 'Chi' },
    bars: [
      ['Anna', '2,5'],
      ['Bruno', '4,5']
    ]
  },
  {
    name: 'ordini.csv',
    data: csv(['Cliente;Totale fattura', 'Rossi;€ 1.200,00', 'Verdi;€ 300,00', 'Rossi;€ 1,50']),
    args: { colonna: 'Totale fattura', operazione: 'somma', per: 'Cliente' },
    bars: [
      ['Rossi', '1201,5'],
      ['Verdi', '300']
    ]
  },
  {
    name: 'viaggi.xlsx',
    data: workbook([
      ['Mezzo', 'Chilometri'],
      ['Treno', 320],
      ['Auto', 45.5],
      ['Treno', 80]
    ]),
    args: { colonna: 'Chilometri', operazione: 'somma', per: 'Mezzo' },
    bars: [
      ['Treno', '400'],
      ['Auto', '45,5']
    ]
  }
]

test('every value of the chart is the one of the sheet, and a bar shows its rows', async ({ fioca }) => {
  // Five sheets, each attached and asked about.
  test.slow()
  const { window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  for (const [index, sheet] of SHEETS.entries()) {
    await window.getByRole('button', { name: 'Allega' }).click()
    const chooser = window.waitForEvent('filechooser')
    await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
    await (await chooser).setFiles({ name: sheet.name, mimeType: 'application/octet-stream', buffer: sheet.data })
    const done = `Fatto ${index + 1}.`
    ollama.replies.push({ tool: 'somma_colonne', args: { ...sheet.args, grafico: 'barre', file: sheet.name } }, done)
    await window.locator('#messaggio').fill('Fammi il grafico')
    await window.getByRole('button', { name: 'Invia' }).click()
    await expect(window.getByText(done)).toBeVisible()
    const chart = window.getByRole('figure', { name: `${sheet.args.colonna} per ${sheet.args.per}` }).last()
    const bars = chart.getByRole('listitem')
    await expect(bars).toHaveCount(sheet.bars.length)
    for (const [at, [name, value]] of sheet.bars.entries()) await expect(bars.nth(at)).toHaveText(`${name}${value}`)
    await expect(chart.getByText(`di «${sheet.name}»`)).toBeVisible()
  }
  expect(ollama.contexts.at(-1)).toContain('Il grafico è già mostrato')

  const first = window.getByRole('figure', { name: 'Importo per Data' })
  await first.getByRole('button', { name: /nov 2026/ }).click()
  const rows = first.getByRole('region')
  await expect(rows.getByRole('listitem')).toHaveText(['09/11/2026 · Spesa · -37,50', '03/11/2026 · Gas · -62,50'])
  if (process.env.SHOT) await first.screenshot({ path: `${process.env.SHOT}/sheet-chart.png` })
  await rows.getByRole('button', { name: 'Chiudi le righe' }).click()
  await expect(rows).toHaveCount(0)

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    const there = phone.getByRole('figure', { name: 'Chilometri per Mezzo' })
    await there.getByRole('button', { name: /Treno/ }).tap()
    await expect(there.getByRole('region').getByRole('listitem')).toHaveCount(2)
    if (process.env.SHOT) await there.screenshot({ path: `${process.env.SHOT}/sheet-chart-phone.png` })
  } finally {
    await browser.close()
  }
})

test('a chart the model added up by hand is drawn again from the sheet', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles({ name: 'casa.csv', mimeType: 'text/csv', buffer: SHEETS[1].data })
  ollama.replies.push(
    'Il cibo pesa meno dell’auto.\n```grafico\n{"tipo":"barre","dati":[{"nome":"Cibo","valore":19},{"nome":"Auto","valore":50}]}\n```'
  )
  ollama.chores.push(
    JSON.stringify({
      file: 'casa.csv',
      colonna: 'Importo',
      operazione: 'somma',
      per: 'Categoria',
      contiene: '',
      grafico: 'barre'
    })
  )
  await window.locator('#messaggio').fill('Un grafico per categoria')
  await window.getByRole('button', { name: 'Invia' }).click()
  const chart = window.getByRole('figure', { name: 'Importo per Categoria' })
  await expect(chart.getByRole('listitem')).toHaveText(['Cibo20', 'Auto50'])
  await expect(window.getByRole('figure')).toHaveCount(1)
  await expect(window.getByText('Il cibo pesa meno')).toBeVisible()

  // After the tool, the same chart written again is not drawn twice.
  ollama.replies.push(
    { tool: 'somma_colonne', args: { ...SHEETS[1].args, grafico: 'barre' } },
    'Di nuovo.\n```grafico\n{"tipo":"barre","dati":[{"nome":"Cibo","valore":20},{"nome":"Auto","valore":50}]}\n```'
  )
  await window.locator('#messaggio').fill('Rifallo')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText('Di nuovo.')).toBeVisible()
  await expect(window.getByRole('button', { name: 'Interrompi' })).toHaveCount(0)
  await expect(window.getByRole('figure')).toHaveCount(2)
})
