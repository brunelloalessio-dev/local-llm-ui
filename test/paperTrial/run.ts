// Not a test file: the trial of «Cosa mi è arrivato?» with a real model. It draws twenty invented papers as slightly
// crooked photos, reads them as the app does and counts the right kinds, days and sums.
// ! It turns the model on: ask before running it. `npm run prova-carte -- [model] [folder]`
// * With a folder it reads real papers instead: photos whose name starts with their kind («lettera-1.jpg»). Of those it
// * prints only the kind, never a word: they stay on this computer.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { webkit } from '@playwright/test'
import { readPaper, type PaperRead } from '../../src/main/paperReader'
import { unloadModel } from '../../src/main/ollama'
import { getSettings } from '../../src/main/store'
import { PAPER_KINDS, type PaperKind } from '../../src/shared/paper'
import { PAPERS, type TrialPaper } from './papers'

/** A photo to read, and what must come out. */
type Sheet = Omit<TrialPaper, 'lines'> & { name: string; photo: string; real?: true }

/** The invented papers as photos: grey light, a little turned, on a table. */
async function drawn(): Promise<Sheet[]> {
  const browser = await webkit.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 1400 } })
    const sheets: Sheet[] = []
    for (const [index, { lines, ...paper }] of PAPERS.entries()) {
      const turn = [-1.6, 0.8, 2, -0.6][index % 4]
      const [head, ...rest] = lines
      await page.setContent(
        `<body style="margin:0;background:#7a6a58"><div style="margin:110px 70px;padding:80px 60px;min-height:820px;
        background:#efece2;color:#2b2b2b;transform:rotate(${turn}deg);font:27px/1.75 Georgia">
        <h1 style="font-size:36px">${head}</h1>${rest.map((line) => `<p style="margin:0 0 12px">${line}</p>`).join('')}</div>`
      )
      const photo = (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64')
      sheets.push({ ...paper, name: head, photo })
    }
    return sheets
  } finally {
    await browser.close()
  }
}

/** The real papers of a folder. */
const fromFolder = (folder: string): Sheet[] =>
  readdirSync(folder)
    .filter((file) => /\.(jpe?g|png)$/i.test(file))
    .flatMap((file) => {
      const word = Object.keys(PAPER_KINDS).find((known) => file.toLowerCase().startsWith(known))
      const kind = word && (PAPER_KINDS[word as keyof typeof PAPER_KINDS] as PaperKind)
      return kind ? [{ kind, name: file, photo: readFileSync(join(folder, file)).toString('base64'), real: true }] : []
    })

/** The day and the sum of a reading, whatever its kind. */
const numbersOf = (read: PaperRead | null) =>
  read && 'card' in read ? read.card : read?.kind === 'receipt' ? read : { day: '', cents: null, doubts: undefined }

const [model = 'gemma4:26b-a4b-it-qat', folder] = process.argv.slice(2)
const settings = { ...getSettings(), ollamaUrl: process.env.OLLAMA_URL ?? getSettings().ollamaUrl }
// `EVERY=4` reads one paper in four: enough while trying something, under a minute.
const every = Number(process.env.EVERY) || 1
// `NO_VISION=1` tries what happens on Windows, where the model reads alone, twice.
const options = process.env.NO_VISION ? { readLines: async () => null } : {}
const sheets = folder ? fromFolder(folder) : (await drawn()).filter((_, index) => index % every === 0)
const right = { kind: 0, day: 0, cents: 0 }
let amber = 0
for (const sheet of sheets) {
  const started = Date.now()
  const read = await readPaper(settings, model, [sheet.photo], new AbortController().signal, options)
  const { day, cents, doubts } = numbersOf(read)
  const good = {
    kind: read?.kind === sheet.kind,
    day: day === (sheet.day ?? ''),
    cents: cents === (sheet.cents ?? null)
  }
  if (good.kind) right.kind++
  if (good.day) right.day++
  if (good.cents) right.cents++
  if (doubts) amber++
  const said = sheet.real
    ? ''
    : ` ${good.day ? 'day ok' : `DAY ${day || '—'}`} ${good.cents ? 'sum ok' : `SUM ${cents ?? '—'}`}` +
      `${doubts ? ` amber ${JSON.stringify(doubts)}` : ''}${read && 'card' in read ? ` | ${read.card.name} | ${read.card.says} | ${read.card.todo} | ${read.card.box ? 'crop' : 'NO CROP'}` : ''}`
  console.log(
    `${good.kind ? 'ok   ' : 'WRONG'} ${sheet.name}: ${read?.kind ?? 'unread'}${said} (${((Date.now() - started) / 1000).toFixed(1)} s)`
  )
}
console.log(
  `KINDS ${right.kind}/${sheets.length}` +
    (folder ? '' : ` · DAYS ${right.day}/${sheets.length} · SUMS ${right.cents}/${sheets.length} · AMBER ${amber}`)
)
await unloadModel(settings, model).catch(() => undefined)
