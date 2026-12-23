// Not a test file: the trial of the three things photographed that are not papers, with a real model. It draws five
// exercises, a fridge and two menus, reads them as the app does and prints what a person has to look at.
// ! It turns the model on: ask before running it. `npm run prova-foto -- [model]`
import { webkit } from '@playwright/test'
import { unloadModel } from '../../src/main/ollama'
import { readPaper } from '../../src/main/paperReader'
import { getSettings } from '../../src/main/store'
import type { PaperKind } from '../../src/shared/paper'

/** What is drawn, what it must be found to be, and the numbers of the result for an exercise. */
type Thing = { kind: PaperKind; html: string; values?: number[] }

const page = (lines: string[], font = '34px/1.8 "Bradley Hand"') =>
  `<div style="margin:120px 80px;padding:60px;min-height:600px;background:#f4f1e8;color:#223;transform:rotate(-1.2deg);font:${font}">${lines.map((line) => `<p style="margin:0 0 14px">${line}</p>`).join('')}</div>`
const exercise = (values: number[], ...lines: string[]): Thing => ({ kind: 'exercise', html: page(lines), values })

const THINGS: Thing[] = [
  exercise([5], 'Es. 4 pag. 112', 'Risolvi: 3x + 5 = 20'),
  exercise([2, 3], 'Risolvi l’equazione', 'x² − 5x + 6 = 0'),
  exercise([80], 'Problema', 'Un treno percorre 120 km in 1,5 ore.', 'A quale velocità media viaggia?'),
  exercise([4, 1], 'Risolvi il sistema', 'x + y = 5', 'x − y = 3'),
  exercise([51], 'Problema', 'Una giacca costa 60 €. C’è uno sconto del 15%.', 'Quanto si paga?'),
  {
    kind: 'fridge',
    html: `<div style="margin:60px;padding:40px;background:#dfe9ee;font:120px/1.5 'Apple Color Emoji'">
      ${['🥚🥚🥚🥛', '🍅🍅🧀', '🥕🥕🥦', '🧅🍋'].map((shelf) => `<div style="border-bottom:10px solid #9fb4bf">${shelf}</div>`).join('')}</div>`
  },
  {
    kind: 'sign',
    html: page(
      [
        'CHEZ MARIE',
        'Soupe à l’oignon 8,50',
        'Confit de canard, pommes sarladaises 19,00',
        'Île flottante 7,00',
        'Fermé le lundi'
      ],
      '34px/1.8 Georgia'
    )
  },
  {
    kind: 'other',
    html: page(['TRATTORIA DA PINO', 'Spaghetti alle vongole 14,00', 'Tiramisù 6,00'], '34px/1.8 Georgia')
  }
]

const [model = 'gemma4:26b-a4b-it-qat'] = process.argv.slice(2)
const settings = { ...getSettings(), ollamaUrl: process.env.OLLAMA_URL ?? getSettings().ollamaUrl }
const browser = await webkit.launch()
const tab = await browser.newPage({ viewport: { width: 1000, height: 1000 } })
let right = 0
for (const { kind, html, values } of THINGS) {
  await tab.setContent(`<body style="margin:0;background:#7a6a58">${html}</body>`)
  const photo = (await tab.screenshot({ type: 'jpeg', quality: 75 })).toString('base64')
  const started = Date.now()
  const read = await readPaper(settings, model, [photo], new AbortController().signal)
  const good = read?.kind === kind
  if (good) right++
  console.log(
    `${good ? 'ok ' : 'NO '} ${kind} → ${read?.kind ?? 'nothing'} (${Math.round((Date.now() - started) / 1000)} s)`
  )
  if (read?.kind === 'exercise') {
    const { hints, result, sure } = read.exercise
    const same = JSON.stringify([...read.exercise.values].sort()) === JSON.stringify([...(values ?? [])].sort())
    console.log(`    ${same ? 'result ok' : 'RESULT WRONG'}: ${result} | ${sure ? 'checked' : 'not checked'}`)
    for (const hint of hints) console.log(`    · ${hint}`)
  }
  if (read?.kind === 'fridge') {
    console.log(`    seen: ${read.fridge.seen.join(', ')}`)
    for (const { recipe, missing } of read.fridge.recipes)
      console.log(`    ${recipe.title}: ${recipe.ingredients.join('; ')} | missing: ${missing.join(', ') || 'none'}`)
  }
  if (read?.kind === 'sign')
    for (const { original, translated, doubt } of read.lines)
      console.log(`    ${original} → ${translated}${doubt ? ' (doubt)' : ''}`)
}
console.log(`${right} of ${THINGS.length} kinds right`)
await browser.close()
await unloadModel(settings, model)
