// Not a test file: the trial of «Da foto a tabella» with a real model. It draws five invented tables as slightly crooked
// photos, three of them in a font like handwriting, reads them as the app does and looks for wrong numbers without amber.
// ! It turns the model on: ask before running it. `npm run prova-tabelle -- [model]`
import { webkit } from '@playwright/test'
import { unloadModel } from '../../src/main/ollama'
import { readPaper } from '../../src/main/paperReader'
import { getSettings } from '../../src/main/store'
import { numbersIn } from '../../src/shared/photoTable'

/** A table to draw: `font` says how it is written. */
type TrialTable = { title: string; font: string; rows: string[][] }

const HAND = 'Bradley Hand, Segoe Print, cursive'
const TABLES: TrialTable[] = [
  {
    title: 'Turni di marzo',
    font: 'Helvetica, Arial',
    rows: [
      ['Nome', 'Ore', 'Paga oraria', 'Totale'],
      ['Anna Belli', '12', '8,50', '102,00'],
      ['Luca Neri', '17', '9,00', '153,00'],
      ['Sara Costa', '9', '8,50', '76,50'],
      ['Ivo Conti', '21', '9,20', '193,20']
    ]
  },
  {
    title: 'Spese del campeggio',
    font: HAND,
    rows: [
      ['Cosa', 'Chi', 'Euro'],
      ['Benzina', 'Marta', '64,30'],
      ['Spesa', 'Paolo', '118,75'],
      ['Piazzola', 'Marta', '90,00'],
      ['Ghiaccio', 'Gino', '7,40'],
      ['Pizza', 'Paolo', '51,60']
    ]
  },
  {
    title: 'Pressione',
    font: HAND,
    rows: [
      ['Giorno', 'Massima', 'Minima', 'Battiti'],
      ['3/11', '128', '81', '67'],
      ['4/11', '134', '86', '71'],
      ['5/11', '121', '79', ''],
      ['6/11', '137', '88', '74'],
      ['7/11', '126', '80', '69']
    ]
  },
  {
    title: 'Listino',
    font: 'Georgia',
    rows: [
      ['Codice', 'Articolo', 'Pezzi', 'Prezzo'],
      ['A-1407', 'Vite 4x40', '1.200', '0,08'],
      ['A-1470', 'Vite 4x60', '850', '0,11'],
      ['B-0331', 'Tassello', '2.400', '0,15'],
      ['C-9016', 'Staffa', '36', '4,75'],
      ['C-9061', 'Mensola', '18', '12,90'],
      ['D-0008', 'Cerniera', '64', '3,05']
    ]
  },
  {
    title: 'Orto',
    font: 'Noteworthy, Segoe Print, cursive',
    rows: [
      ['Ortaggio', 'Semina', 'Raccolta', 'Kg'],
      ['Zucchine', '12/4', '20/6', '14,5'],
      ['Pomodori', '2/5', '28/7', '31'],
      ['Fagiolini', '19/5', '15/7', '6,8'],
      ['Zucca', '7/5', '30/9', '22,3']
    ]
  }
]

/** A table as a photo: grey light, a little turned. */
async function drawn(): Promise<string[]> {
  const browser = await webkit.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } })
    const photos: string[] = []
    for (const [index, { title, font, rows }] of TABLES.entries()) {
      const body = rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td style="border:1px solid #888;padding:14px 22px">${cell}</td>`).join('')}</tr>`
        )
        .join('')
      await page.setContent(
        `<body style="margin:0;background:#7a6a58"><div style="margin:70px;padding:40px;background:#efece2;color:#26324d;
        transform:rotate(${[-1.4, 1.2, 0.6, -0.8, 1.8][index]}deg);font:32px/1.3 ${font}"><p>${title}</p>
        <table style="border-collapse:collapse">${body}</table></div>`
      )
      photos.push((await page.screenshot({ type: 'jpeg', quality: 75 })).toString('base64'))
    }
    return photos
  } finally {
    await browser.close()
  }
}

const [model = 'gemma4:26b-a4b-it-qat'] = process.argv.slice(2)
const settings = { ...getSettings(), ollamaUrl: process.env.OLLAMA_URL ?? getSettings().ollamaUrl }
// `NO_VISION=1` tries what happens on Windows, where the model reads alone, twice.
const options = process.env.NO_VISION ? { readLines: async () => null } : {}
const result = { shape: 0, silent: 0, amber: 0, cells: 0 }
for (const [index, photo] of (await drawn()).entries()) {
  const { title, rows } = TABLES[index]
  const started = Date.now()
  const read = await readPaper(settings, model, [photo], new AbortController().signal, options)
  const took = ((Date.now() - started) / 1000).toFixed(1)
  if (read?.kind !== 'table') {
    console.log(`WRONG ${title}: ${read?.kind ?? 'unread'} (${took} s)`)
    continue
  }
  const { table } = read
  const shape = table.rows.length === rows.length && table.rows[0].length === rows[0].length
  const doubted = new Set(table.doubts.map(([r, c]) => `${r}:${c}`))
  const wrong = rows.flatMap((row, r) =>
    row.flatMap((cell, c) =>
      numbersIn(cell).join() === numbersIn(table.rows[r]?.[c] ?? '').join()
        ? []
        : [`${cell} → ${table.rows[r]?.[c]}${doubted.has(`${r}:${c}`) ? ' (amber)' : ' SILENT'}`]
    )
  )
  if (shape) result.shape++
  result.silent += wrong.filter((line) => line.endsWith('SILENT')).length
  result.amber += table.doubts.length
  result.cells += rows.length * rows[0].length
  const amber = table.doubts.map(([r, c]) => table.rows[r][c] || '—').join(', ')
  console.log(
    `${shape ? 'ok   ' : 'SHAPE'} ${title}: ${table.rows.length}x${table.rows[0].length}, wrong [${wrong.join('; ')}], ` +
      `amber [${amber}]${table.missing ? ', a row is missing' : ''} (${took} s)`
  )
}
console.log(
  `SHAPES ${result.shape}/${TABLES.length} · WRONG WITHOUT AMBER ${result.silent} · AMBER ${result.amber}/${result.cells}`
)
await unloadModel(settings, model).catch(() => undefined)
