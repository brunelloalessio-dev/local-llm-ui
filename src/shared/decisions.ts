// «What I decided so far»: decisions, things to do and stable facts drawn from a chat by its model.
// A small model writes three headed lists more reliably than JSON, so that is the format asked for.
import { DECISIONS_ITEM_MAX, DECISIONS_ITEMS_MAX } from './limits'
import { isObject, oneLine } from './validate'

/** The three lists, saved on the chat. ! Stored on disk: the names do not change. */
export type ChatDecisions = {
  /** When they were drawn, in milliseconds. */
  at: number
  decisions: string[]
  todos: string[]
  facts: string[]
}

/** The request to the model. Fixed headers in Italian, the items in the language of the chat. */
export const DECISIONS_PROMPT = `Leggi la chat e tira fuori solo quello che è stato stabilito, senza inventare.
Rispondi solo in questo formato, con i tre titoli esattamente così e una voce per riga che comincia con «- »:
DECISIONI:
- ...
DA FARE:
- ...
FATTI:
- ...
DECISIONI sono le scelte prese; DA FARE le cose ancora da fare; FATTI i dati stabili (nomi, numeri, date, vincoli).
Voci brevi, nella lingua in cui scrive l'utente. Se una sezione non ha niente, lasciala senza voci.`

/** A small model fills an empty list with «Nessuna decisione presa.»: it is not an item. */
const EMPTY_ITEM =
  /^((nessun[oa]?|niente|none|nothing)|(nessun[oa]?|no) (decision[ei]|azion[ei]|fatt[oi]|cos[ae]|voc[ei]|element[oi]|decisions?|to-?dos?|facts?|actions?)(?: (?:pres[aeio]|emers[oa]|emersi|stabilit[oa]|da fare|da registrare|found|made|yet|to do|recorded))*)\.?$/i

/** The headers, as the model may write them: the asked ones and their English. */
const HEADERS: [keyof Omit<ChatDecisions, 'at'>, RegExp][] = [
  ['decisions', /^(decisioni|decisions)\s*:?\s*$/i],
  ['todos', /^(da fare|to do|todo|to-do)\s*:?\s*$/i],
  ['facts', /^(fatti|facts)\s*:?\s*$/i]
]

/**
 * Reads the answer of the model. Lines outside a section, empty items and «none» are dropped.
 *
 * @param raw - what the model wrote
 * @param now - the moment, in milliseconds
 * @returns the lists, or null when not even one header is there
 * @example parseDecisions('DECISIONI:\n- Postgres\nDA FARE:\nFATTI:', 1).decisions // ['Postgres']
 */
export function parseDecisions(raw: string, now: number): ChatDecisions | null {
  const result: ChatDecisions = { at: now, decisions: [], todos: [], facts: [] }
  let section: keyof Omit<ChatDecisions, 'at'> | null = null
  let found = false
  for (const line of raw.split('\n')) {
    const clean = line.replace(/^[#*\s]+|[*\s]+$/g, '')
    const header = HEADERS.find(([, pattern]) => pattern.test(clean))
    if (header) {
      section = header[0]
      found = true
      continue
    }
    const item = oneLine(clean.replace(/^[-•·\d.)\s]+/, ''), DECISIONS_ITEM_MAX)
    if (!section || !item || EMPTY_ITEM.test(item)) continue
    if (result[section].length < DECISIONS_ITEMS_MAX) result[section].push(item)
  }
  return found ? result : null
}

/**
 * Checks the lists read from disk or from a copy.
 *
 * @param value - anything
 * @returns the lists, or undefined when the shape is wrong
 */
export function savedDecisions(value: unknown): ChatDecisions | undefined {
  if (!isObject(value) || typeof value.at !== 'number') return undefined
  /** The items as a list, or an empty one when they are not a list. */
  const list = (items: unknown) =>
    Array.isArray(items)
      ? items
          .map((item) => oneLine(item, DECISIONS_ITEM_MAX))
          .filter(Boolean)
          .slice(0, DECISIONS_ITEMS_MAX)
      : []
  return { at: value.at, decisions: list(value.decisions), todos: list(value.todos), facts: list(value.facts) }
}

/**
 * The lists as plain text, to copy.
 *
 * @param decisions - the lists
 * @param titles - the three titles in the language of the screen
 * @returns the text, one section after the other
 */
export function decisionsText(
  decisions: ChatDecisions,
  titles: Record<'decisions' | 'todos' | 'facts', string>
): string {
  return (['decisions', 'todos', 'facts'] as const)
    .filter((key) => decisions[key].length)
    .map((key) => `${titles[key]}\n${decisions[key].map((item) => `- ${item}`).join('\n')}`)
    .join('\n\n')
}
