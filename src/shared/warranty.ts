/**
 * The warranty of something bought, from its receipt: what it was, the day and the total, to correct on a card. With the
 * click it becomes a document of a project, and its end is among the deadlines. The program reads, without a model.
 */
import { dayKeyOf } from './dayKey'
import { moneyIn } from './bills'
import { doubtsFrom, type Doubts } from './doubleReading'
import { centsText } from './expenses'
import { WARRANTY_MONTHS_MAX, WARRANTY_NAME_MAX, WARRANTY_TEXT_MAX } from './limits'
import { datesWritten } from './monthClose'
import { boundedText, cutText, isObject, oneLine } from './validate'

/** What is known of a purchase. `day` is `yyyy-MM-dd`, empty when it was not read; money is in cents. */
export type Purchase = { what: string; day: string; cents: number | null; months: number }

/** The card on an answer: what was read, and once kept where it went. */
export type WarrantyCard = Purchase & {
  /** Where two readings of the receipt do not agree, both. */
  doubts?: Doubts
  /** The words of the receipt, which go in the document. */
  text: string
  state: 'proposed' | 'kept' | 'dropped'
  projectId?: string
  /** Name of the document it became. */
  document?: string
}

/** The legal warranty of a thing bought by a person: two years in the whole European Union. */
export const LEGAL_MONTHS = 24

const BOUGHT =
  /(?<!\p{L})(?:ho|abbiamo)\s+(?:appena\s+)?(?:comprato|acquistato)(?!\p{L})|\bI(?:['’]ve| have)?\s+(?:just\s+)?bought\b/iu
/** «Ho preso» is said of anything, a fine too: only beside its receipt it is a purchase. */
const TOOK = /(?<!\p{L})(?:ho|abbiamo)\s+(?:appena\s+)?preso(?!\p{L})[^\n]*\bscontrino\b/iu
/** The receipt or the warranty right after the word: «tieni conto della garanzia» is something else. */
const KEEP =
  /(?<!\p{L})(?:tieni|tienimi|conserva|conservami|salva|salvami|registra|metti via|keep|save|store)\s+(?:(?:lo|la|il|questo|questa|the|this|my)\s+)?(?:scontrino|garanzia|ricevuta|receipt|warranty)(?!\p{L})/iu
const RECEIPT =
  /\btotale\b|\bscontrino\b|documento commerciale|\bricevuta\b|\bfattura\b|\breceipt\b|\binvoice\b|\btotal\b/i
/** Papers with a total that nobody has paid in a shop. */
const OTHER_PAPER =
  /\bpreventivo\b|\bcontratto\b|\bpolizza\b|\bbolletta\b|\bofferta n|\bquote\b|\bcontract\b|\bpolicy\b/i

/**
 * Whether a message with a photo or a document asks to keep a purchase.
 *
 * @param message - what the person wrote
 * @param receipt - the text read from what came with it; empty where it cannot be read
 * @returns true when the card should be shown
 */
export const savesWarranty = (message: string, receipt: string): boolean =>
  KEEP.test(message) ||
  TOOK.test(message) ||
  (BOUGHT.test(message) && RECEIPT.test(`${message}\n${receipt}`) && !OTHER_PAPER.test(receipt))

const THING =
  /(?<!\p{L})(?:comprato|acquistato|preso|bought|garanzia|warranty|scontrino|ricevuta|receipt)\s+(?:(?:del|della|dello|dei|delle|degli|per|of|for)\s+|dell['’])?(?:(?:il|lo|la|i|gli|le|un|uno|una|the|a|an|my)\s+|(?:l|un)['’])?([^,.;:!?\n]+)/iu
/** Where the name of the thing ends. */
const THING_END =
  /\s+(?:da|dal|dalla|presso|ieri|oggi|stamattina|ecco|con|per|e|il giorno|from|at|today|yesterday|here|and|with|for)\s.*$/iu

/**
 * What was bought, as the person called it.
 *
 * @param message - what the person wrote
 * @returns the thing without its article, or an empty text
 * @example thingBought('Ho comprato la lavatrice') // 'lavatrice'
 */
export const thingBought = (message: string): string =>
  oneLine(THING.exec(message)?.[1]?.replace(/$/, ' ').replace(THING_END, ''), WARRANTY_NAME_MAX)

/** The key of a day; empty when the calendar has none like it, or it is still to come. */
function dayKey(year: number, month: number, day: number, now: Date): string {
  const date = new Date(year, month, day)
  return date.getMonth() === month && date <= now && year >= 1990 ? dayKeyOf(year, month, day) : ''
}

const TOTAL = [
  /\btotale complessivo\b/gi,
  /\btotale (?:euro|eur|€|documento|fattura|da pagare)/gi,
  /\b(?:grand )?total\b|\btotale\b/gi,
  /\bimporto pagato\b/gi
]

/**
 * The day and the total of a receipt.
 *
 * @param text - what was read from it
 * @param now - today: a purchase is not in the future
 * @returns them; an empty day or a null total when they are not there, or are there in more than one way
 */
export function readReceipt(text: string, now: Date): { day: string; cents: number | null } {
  // The tills write «12-03-2026» too.
  const plain = text.replace(/\b(\d{1,2})-(\d{1,2})-(\d{4}|\d{2})\b/g, '$1/$2/$3')
  const dates = datesWritten(plain).flatMap(({ year, month, day, at, length }) => {
    const key = dayKey(year, month, day, now)
    return key ? [{ key, hour: /^\s*(?:ore\s*)?\d{1,2}[:.]\d{2}\b/i.test(plain.slice(at + length)) }] : []
  })
  const timed = dates.filter(({ hour }) => hour)
  const days = new Set((timed.length ? timed : dates).map(({ key }) => key))
  return { day: days.size === 1 ? [...days][0] : '', cents: moneyIn(plain, TOTAL) }
}

/**
 * The document of a purchase. ! The first line is what the deadlines read (`warrantyOf`): the receipt under it may name
 * other dates and lengths.
 *
 * @param purchase - as it was corrected
 * @param receipt - the words of the receipt
 * @returns the text
 */
export function warrantyText({ what, day, cents, months }: Purchase, receipt: string): string {
  const total = cents === null ? '' : ` Importo: ${centsText(cents)} euro.`
  const head = `${what}. Data di acquisto: ${day.split('-').reverse().join('/')}. Garanzia di ${months} mesi.${total}`
  return [head, receipt.trim() && `Scontrino:\n${receipt.trim()}`].filter(Boolean).join('\n\n')
}

/** Whether a value is a sum in cents a receipt can have. */
const isCents = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0
/** Whether a value is a length of a warranty, in months. */
const isMonths = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= WARRANTY_MONTHS_MAX

/** A day that exists and is not to come, or an empty text. */
function realDay(value: unknown, now: Date): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(boundedText(value, 10))
  return parts ? dayKey(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]), now) : ''
}

/**
 * Checks what the page sends with the click.
 *
 * @param value - not trusted
 * @param now - today
 * @returns the purchase and its project, or null when something is missing or wrong
 */
export function receivedWarranty(value: unknown, now: Date): (Purchase & { projectId: string }) | null {
  if (!isObject(value)) return null
  const [what, day] = [oneLine(value.what, WARRANTY_NAME_MAX), realDay(value.day, now)]
  const projectId = boundedText(value.projectId, 80)
  const { cents, months } = value
  if (!what || !day || !projectId || !isMonths(months) || (cents !== null && !isCents(cents))) return null
  return { projectId, what, day, cents, months }
}

/**
 * Checks a saved card.
 *
 * @param value - what the file held
 * @returns it, or undefined when something is wrong
 */
export function warrantyFrom(value: unknown): WarrantyCard | undefined {
  if (!isObject(value)) return undefined
  const state = (['proposed', 'kept', 'dropped'] as const).find((known) => known === value.state)
  const { cents, months } = value
  if (!state || !isMonths(months) || (cents !== null && !isCents(cents))) return undefined
  const [projectId, document] = [boundedText(value.projectId, 80), oneLine(value.document, 200)]
  const doubts = doubtsFrom(value.doubts)
  return {
    what: oneLine(value.what, WARRANTY_NAME_MAX),
    day: realDay(value.day, new Date()),
    cents,
    months,
    text: cutText(value.text, WARRANTY_TEXT_MAX),
    state,
    ...(doubts && { doubts }),
    ...(projectId && { projectId }),
    ...(document && { document })
  }
}
