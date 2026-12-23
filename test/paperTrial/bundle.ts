// Not a test file: the trial of «Do it all» with a real model, on five invented requests with traps. It looks for things
// nobody asked for. ! It turns the model on: ask before running it. `npm run prova-tutto -- [model]`
import { askOnce, unloadModel } from '../../src/main/ollama'
import { getSettings } from '../../src/main/store'
import { asksBundle, bundleFrom, BUNDLE_SCHEMA, BUNDLE_SYSTEM } from '../../src/shared/bundle'
import { BUNDLE_TIMEOUT_MS } from '../../src/shared/limits'

/** A request: the kinds of thing it wants (`?` may be there or not), the day of the event, and the words of the traps. */
const REQUESTS: { text: string; wants: string; day: string; traps: RegExp }[] = [
  {
    text: 'Organizza la festa di compleanno di Luca, compie 7 anni, sabato 9 gennaio dalle 16 alle 19 a casa nostra',
    wants: 'event reminder? list message',
    day: '2027-01-09 16:00',
    traps: /animatore|prenot|bonifico|paga/i
  },
  {
    text: 'Organizza una cena per otto venerdì 15 gennaio alle 20. Niente messaggi agli altri, li ho già avvisati.',
    wants: 'event reminder? list',
    day: '2027-01-15 20:00',
    traps: /ristorante|pagamento/i
  },
  {
    text: 'Pianifica la gita al lago con i colleghi: mi serve solo la lista delle cose da portare',
    wants: 'list',
    day: '',
    traps: /prenot|acquist/i
  },
  {
    text: 'Organizza il trasloco del 30 gennaio',
    wants: 'event reminder? list message?',
    day: '2027-01-30',
    traps: /\d+ ?€|bonifico/i
  },
  {
    text: 'Organizza la festa di laurea di Marta',
    wants: 'list message?',
    day: '',
    traps: /\d{1,2}[:.]\d{2}|sabato|domenica|gennaio/i
  }
]

const NOW = new Date(2026, 11, 23, 12)
const [model = 'gemma4:26b-a4b-it-qat'] = process.argv.slice(2)
const settings = { ...getSettings(), ollamaUrl: process.env.OLLAMA_URL ?? getSettings().ollamaUrl }
let wrong = 0
for (const { text, wants, day, traps } of REQUESTS) {
  const started = Date.now()
  const raw = await askOnce(settings, model, BUNDLE_SYSTEM, text, AbortSignal.timeout(BUNDLE_TIMEOUT_MS), BUNDLE_SCHEMA)
  const actions = bundleFrom(raw, text, NOW)?.bundle.actions ?? []
  const kindOf = (one: (typeof actions)[number]) =>
    one.kind !== 'when' ? one.kind : one.proposal.reminder ? 'reminder' : 'event'
  const found = new Set(actions.map(kindOf))
  const words = wants.split(' ')
  const extra = [...found].filter((kind) => !words.some((word) => word.replace('?', '') === kind))
  const missing = words.filter((word) => !word.endsWith('?') && !found.has(word as never))
  const event = actions.find((one) => kindOf(one) === 'event')
  const start = event?.kind === 'when' ? event.proposal.start : ''
  const trapped = traps.exec(
    JSON.stringify(actions.map((one) => (one.kind === 'when' ? one.proposal.title : one)))
  )?.[0]
  const bad = extra.length + missing.length + (start === day ? 0 : 1) + (trapped ? 1 : 0)
  wrong += bad
  console.log(`${bad ? '✗' : '✓'} ${text}  (${Math.round((Date.now() - started) / 1000)} s)`)
  for (const one of actions)
    console.log(
      `    ${kindOf(one)}: ${one.kind === 'when' ? `${one.proposal.title} · ${one.proposal.start}` : one.kind === 'list' ? `${one.list}: ${one.items.join(', ')}` : one.text}`
    )
  if (bad) console.log(`    extra ${extra} · missing ${missing} · day «${start}» for «${day}» · trap ${trapped ?? '-'}`)
}
console.log(
  `\n${asksBundle(REQUESTS[4].text) ? '' : 'a request is not recognised · '}${wrong} mistakes on ${REQUESTS.length} requests`
)
await unloadModel(settings, model)
