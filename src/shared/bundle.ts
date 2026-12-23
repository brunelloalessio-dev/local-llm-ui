/**
 * «Do it all»: everything a request needs on one card (events, reminders, things for a list, a message to copy), each
 * with its own tick, and one click for the ticked ones. The model only prepares the card. ! There is no action that sends,
 * pays or deletes, and none is to be added. Logic only, with no Electron and no DOM.
 */
import { eventFromArgs, reminderFromArgs, wallClock, type EventProposal } from './calendarEvent'
import { localDay } from './dayKey'
import { movedByText } from './eventMoment'
import { BUNDLE_ACTIONS_MAX, BUNDLE_MESSAGE_MAX, EVENT_TITLE_MAX } from './limits'
import { fold } from './memorySearch'
import { dayMeant } from './minutes'
import { MONTH_INDEX } from './monthClose'
import { listFromArgs } from './tickList'
import { isObject, isText, oneLine, trimmedText } from './validate'

/** What an action does. `when` is an event or a reminder. */
type What =
  | { kind: 'when'; proposal: EventProposal }
  | { kind: 'list'; list: string; items: string[] }
  | { kind: 'message'; text: string }

const STATES = ['proposed', 'done', 'failed', 'dropped'] as const

/** One action of the card, and what became of it. ! Stored with the message: the names do not change. */
export type BundleAction = What & {
  state: (typeof STATES)[number]
  /** Why it was not done, in the language of the screen at that moment. */
  problem?: string
}

/** The card as it is saved on the answer. */
export type Bundle = { title: string; actions: BundleAction[] }

/** An action ticked on the card, with what was corrected on its row. */
export type BundlePick = {
  index: number
  title?: string
  /** The day and time, as `momentText` writes them. */
  when?: string
  items?: string[]
  text?: string
}

const VERB = '(?:organizz(?:a|ami|iamo|are)|pianific(?:a|ami|hiamo|are)|prepara(?:mi)? tutto|plan|organi[sz]e|arrange)'
const THING =
  '(?:feste|festa|festicciola|compleanno|cena|pranzo|aperitivo|grigliata|viaggio|vacanza|gita|weekend|trasloco|matrimonio|' +
  'battesimo|cresima|comunione|laurea|cerimonia|assemblea|torneo|riunione|party|birthday|dinner|lunch|barbecue|trip|' +
  'holiday|move|wedding|christening|graduation|tournament|meeting)'
const ASKS = new RegExp(
  `(?<!\\p{L})(?:${VERB}(?!\\p{L})[^\\n?]{0,60}(?<!\\p{L})${THING}|(?:fai|pensa a|prepara) tutto|do it all)(?!\\p{L})`,
  'iu'
)

/** @param text - what the person wrote @returns whether it asks to organise something, and not only how one does it */
export const asksBundle = (text: string): boolean => ASKS.test(text) && !/^\s*(?:come|cosa|how|what)\b/i.test(text)

const text = { type: 'string' }
/** The schema of a list of objects. */
const list = (properties: Record<string, unknown>) => ({
  type: 'array',
  items: { type: 'object', properties, required: Object.keys(properties) }
})
/** The shape of the answer. */
export const BUNDLE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    titolo: text,
    // Said first and apart: a model told to leave parts empty leaves them all empty (23/12/2026).
    esclusi: { type: 'array', items: { type: 'string', enum: ['evento', 'promemoria', 'liste', 'messaggio'] } },
    evento: {
      type: 'object',
      properties: { titolo: text, quando: text, dalle: text, alle: text, luogo: text },
      required: ['titolo', 'quando', 'dalle', 'alle', 'luogo']
    },
    promemoria: list({ cosa: text, giorni_prima: { type: 'integer' }, ora: text }),
    liste: { ...list({ lista: text, cose: { type: 'array', items: text, minItems: 3 } }), minItems: 1 },
    messaggio: text
  },
  required: ['titolo', 'esclusi', 'evento', 'promemoria', 'liste', 'messaggio']
}

/** The instructions. ! The shape is written here too: a server in the OpenAI format drops the schema. */
export const BUNDLE_SYSTEM =
  'Qualcuno ti chiede di organizzare qualcosa e conta su di te per non dimenticare niente. Riempi tutte le parti. ' +
  '«esclusi»: le parti che la richiesta dice di non volere («niente messaggi» esclude il messaggio, «solo la lista» esclude ' +
  'tutte le altre), di solito nessuna. ' +
  '«titolo»: di che si tratta, due o tre parole. «evento»: l’appuntamento; in «quando» le parole della richiesta che ' +
  'dicono il giorno, copiate («sabato 9 gennaio»), vuoto se non lo dice: non calcolare date e non inventarle; in «dalle» e ' +
  '«alle» le ore come HH:MM, vuote se non le dice; in «luogo» solo quello scritto nella richiesta. «promemoria»: da uno a ' +
  'tre lavori da fare prima, con quanti giorni prima e a che ora (HH:MM). «liste»: una lista da sei a dodici cose precise ' +
  'da comprare, portare o preparare per quell’occasione e per quante persone sono («candeline», «piatti di carta»), poche ' +
  'parole ciascuna. «messaggio»: due o tre frasi pronte da mandare a chi è invitato o deve saperlo, con giorno, ora e ' +
  'luogo solo se la richiesta li dice, senza parti da riempire. Niente pagamenti o prenotazioni già fatte. Scrivi nella lingua della richiesta. ' +
  `Rispondi solo con un oggetto JSON di questa forma: ${JSON.stringify(BUNDLE_SCHEMA)}`

/** Words as they are compared: no capitals, accents nor signs. */
const bare = (words: string): string => ` ${(fold(words).match(/[\p{L}\p{N}]+/gu) ?? []).join(' ')} `
const objects = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter(isObject) : [])
/** `9:30` and `09.30` as `09:30`; nothing for what is not a time. */
const clock = (value: unknown): string => {
  const [, hours, minutes] = /^(\d{1,2})[:.](\d{2})$/.exec(oneLine(value, 10)) ?? []
  return hours && Number(hours) < 24 && Number(minutes) < 60 ? `${hours.padStart(2, '0')}:${minutes}` : ''
}

const MONTHS = Object.keys(MONTH_INDEX).join('|')
/** An hour as people write it: «alle 16», «16-19», «16:30». Not «9 gennaio» nor «9/1», which are days. */
const HOURS = new RegExp(
  `(?<!\\p{L})(?:alle|dalle|ore|le|at|from|to|till|until)\\s+(?:ore\\s+)?(\\d{1,2})(?![\\d/]|\\s*(?:${MONTHS})(?!\\p{L}))|` +
    `(?<!\\d)(\\d{1,2})(?:[:.]\\d{2}(?!\\d)|\\s*[-–]\\s*(\\d{1,2})(?![\\d/])|\\s*(?:am|pm)(?!\\p{L}))`,
  'giu'
)

/** The hours a person wrote; «alle 7» may be of the evening. */
function hoursSaid(asked: string): Set<number> {
  const said = [...asked.matchAll(HOURS)].flatMap(([, ...found]) => found.filter(Boolean).map(Number))
  if (/mezzogiorno|noon/i.test(asked)) said.push(12)
  return new Set(said.flatMap((hour) => (hour < 12 ? [hour, hour + 12] : [hour])))
}

/**
 * Reads what the model prepared. ! The day is worked out here from the words of the person, never by the model, and what
 * they did not say (a place, an hour) is taken away: without a day there is no event and no reminder.
 *
 * @param raw - its answer, not trusted
 * @param asked - what the person wrote
 * @param now - today
 * @returns the card and whether the day is missing; null when there is nothing to put on a card
 */
export function bundleFrom(raw: string, asked: string, now: Date): { bundle: Bundle; noDay: boolean } | null {
  let read: unknown
  try {
    read = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isObject(read)) return null
  const said = bare(asked)
  const hours = hoursSaid(asked)
  const out = new Set(Array.isArray(read.esclusi) ? read.esclusi : [])
  const event = isObject(read.evento) ? read.evento : {}
  const when = oneLine(event.quando, EVENT_TITLE_MAX)
  const day = when && said.includes(bare(when)) ? dayMeant(when, now, now) : ''
  const actions: BundleAction[] = []
  const add = (made: { proposal: EventProposal } | { errore: string }) =>
    'proposal' in made && actions.push({ kind: 'when', proposal: made.proposal, state: 'proposed' })
  const name = oneLine(event.titolo, EVENT_TITLE_MAX) || oneLine(read.titolo, EVENT_TITLE_MAX)
  if (day && name) {
    // An hour the person never wrote is not theirs: the event lasts all day, and the row lets them pick one.
    const [from, to] = [clock(event.dalle), clock(event.alle)].map((time) =>
      time && hours.has(Number(time.slice(0, 2))) ? time : ''
    )
    const place = oneLine(event.luogo, EVENT_TITLE_MAX)
    const own = eventFromArgs({
      titolo: name,
      inizio: from ? `${day} ${from}` : day,
      ...(from && to > from && { fine: `${day} ${to}` }),
      ...(place && said.includes(bare(place)) && { luogo: place })
    })
    if (!out.has('evento')) add(own)
    for (const one of out.has('promemoria') ? [] : objects(read.promemoria).slice(0, BUNDLE_ACTIONS_MAX)) {
      const before = Number(one.giorni_prima)
      if (!Number.isInteger(before) || before < 0 || before > 365) continue
      const date = new Date(`${day}T12:00`)
      date.setDate(date.getDate() - before)
      // Too late already: a reminder in the past would never ring.
      if (localDay(date) < localDay(now)) continue
      add(reminderFromArgs({ titolo: one.cosa, quando: [localDay(date), clock(one.ora)].filter(Boolean).join(' ') }))
    }
  }
  for (const one of out.has('liste') ? [] : objects(read.liste)) {
    const made = listFromArgs(one)
    if (!('error' in made)) actions.push({ kind: 'list', list: made.list, items: made.items, state: 'proposed' })
  }
  const words = out.has('messaggio') ? '' : trimmedText(read.messaggio, BUNDLE_MESSAGE_MAX)
  if (words) actions.push({ kind: 'message', text: words, state: 'proposed' })
  if (!actions.length) return null
  const title = oneLine(read.titolo, EVENT_TITLE_MAX) || name
  return { bundle: { title, actions: actions.slice(0, BUNDLE_ACTIONS_MAX) }, noDay: !day }
}

/**
 * The card for a computer that is not a Mac: it has no Reminders, and an event opens as a file for its calendar. A
 * reminder becomes a short event.
 */
export const withFiles = ({ title, actions }: Bundle): Bundle => ({
  title,
  actions: actions.map((action) => {
    if (action.kind !== 'when') return action
    const { reminder, ...proposal } = action.proposal
    const made = reminder && eventFromArgs({ titolo: proposal.title, inizio: proposal.start, durata_minuti: 30 })
    return { ...action, proposal: { ...(made && 'proposal' in made ? made.proposal : proposal), opensFile: true } }
  })
})

/** What the model remembers of the card in the messages after. */
export const bundleForModel = (answer: string, { title, actions }: Bundle): string =>
  [
    answer,
    `Scheda «${title}», da confermare con un clic:`,
    ...actions.map((action) =>
      action.kind === 'when'
        ? `- ${action.proposal.reminder ? 'promemoria' : 'evento'}: ${action.proposal.title}, ${action.proposal.start}`
        : action.kind === 'list'
          ? `- lista ${action.list}: ${action.items.join(', ')}`
          : `- messaggio: ${action.text}`
    )
  ].join('\n')

/** A moment as it is saved, or nothing. */
const moment = (value: unknown): string => {
  const clean = oneLine(value, 20)
  return wallClock(clean) ? clean : ''
}

/**
 * Checks a saved card.
 *
 * @param value - what the file held
 * @returns it, or undefined when something is wrong
 */
export function savedBundle(value: unknown): Bundle | undefined {
  if (!isObject(value) || !Array.isArray(value.actions)) return undefined
  const actions = objects(value.actions)
    .slice(0, BUNDLE_ACTIONS_MAX)
    .flatMap((one): BundleAction[] => {
      const problem = oneLine(one.problem, EVENT_TITLE_MAX)
      const state = STATES.find((known) => known === one.state) ?? 'dropped'
      const rest = { state, ...(problem && { problem }) }
      if (one.kind === 'message') {
        const words = trimmedText(one.text, BUNDLE_MESSAGE_MAX)
        return words ? [{ kind: 'message', text: words, ...rest }] : []
      }
      if (one.kind === 'list') {
        const made = listFromArgs({ lista: one.list, cose: one.items })
        return 'error' in made ? [] : [{ kind: 'list', list: made.list, items: made.items, ...rest }]
      }
      const { proposal } = one
      if (!isObject(proposal)) return []
      const [title, start, end] = [
        oneLine(proposal.title, EVENT_TITLE_MAX),
        moment(proposal.start),
        moment(proposal.end)
      ]
      const location = oneLine(proposal.location, EVENT_TITLE_MAX)
      if (!title || !start || !end) return []
      const kept: EventProposal = {
        title,
        start,
        end,
        allDay: proposal.allDay === true,
        ...(location && { location }),
        ...(proposal.reminder === true && { reminder: true }),
        ...(proposal.opensFile === true && { opensFile: true })
      }
      return [{ kind: 'when', proposal: kept, ...rest }]
    })
  const title = oneLine(value.title, EVENT_TITLE_MAX)
  return title && actions.length ? { title, actions } : undefined
}

/** The actions still to do: never tried, or tried without success. */
export const openActions = (bundle: Bundle): number[] =>
  bundle.actions.flatMap(({ state }, index) => (state === 'proposed' || state === 'failed' ? [index] : []))

/**
 * Reads what was ticked on the card. ! What to do comes from the card: a page can only correct its words and day.
 *
 * @param value - not trusted
 * @param bundle - the card
 * @returns the ticked actions still to do, each once
 */
export function bundlePicksFrom(value: unknown, bundle: Bundle): BundlePick[] {
  const open = openActions(bundle)
  const out: BundlePick[] = []
  for (const raw of objects(value)) {
    const index = open.find((at) => at === raw.index)
    if (index === undefined || out.some((pick) => pick.index === index)) continue
    out.push({
      index,
      ...(isText(raw.title) && { title: raw.title }),
      ...(isText(raw.when) && { when: raw.when }),
      ...(Array.isArray(raw.items) && { items: raw.items.filter(isText) }),
      ...(isText(raw.text) && { text: raw.text })
    })
  }
  return out
}

/**
 * An action with the corrections made on its row.
 *
 * @param action - the action on the card
 * @param pick - what was corrected
 * @returns the action to do, or null when what is written cannot be used: a day that does not exist, or nothing left
 */
export function corrected(action: BundleAction, pick: BundlePick): BundleAction | null {
  if (action.kind === 'message') {
    const text = pick.text === undefined ? action.text : trimmedText(pick.text, BUNDLE_MESSAGE_MAX)
    return text ? { ...action, text } : null
  }
  if (action.kind === 'list') {
    if (!pick.items) return action
    const made = listFromArgs({ lista: action.list, cose: pick.items })
    return 'error' in made ? null : { ...action, items: made.items }
  }
  const title = pick.title === undefined ? action.proposal.title : oneLine(pick.title, EVENT_TITLE_MAX)
  const moved = pick.when === undefined ? action.proposal : movedByText(action.proposal, pick.when)
  return title && moved ? { ...action, proposal: { ...moved, title } } : null
}
