/**
 * The deadlines written in the documents of the projects, for the week sheet: found by the program, without a model.
 * ! One less is better than one made up: a date counts only when a word of deadline leads to it. Logic only.
 */
import { cancelDeadline } from './cancelBy'
import { DEADLINES_AHEAD_MONTHS } from './limits'
import { datesWritten, type FoundDate } from './monthClose'
import { documentPieces, type ProjectDocument } from './projectDocuments'
import { isSheetFile, sheetsOf } from './sheetSum'

/** What happens on the day: the last to cancel, the end, a renewal, a payment, the end of a warranty. */
export type DeadlineKind = 'cancel' | 'expiry' | 'renewal' | 'payment' | 'warranty'

/** A deadline of a document. `day` is `yyyy-MM-dd`; `what` names the paper, or the line of a sheet. */
export type Deadline = { day: string; kind: DeadlineKind; what: string; document: string; page: number | null }

/** The words that lead to a date, right before it. The first that fits the end of the text says the kind. */
const LEADS: [DeadlineKind, RegExp][] = [
  [
    'warranty',
    /(?<!\p{L})(?:garanzia|warranty)(?!\p{L})[^.;\d]{0,20}\b(?:fino al?|scade il|scadenza|until|expires on|valida fino al)\s*:?\s*$/iu
  ],
  [
    'payment',
    /(?<!\p{L})(?:pagare|pagamento|versare|saldare|saldo|payable|pay|payment due)(?!\p{L})[^.;\d]{0,40}\b(?:entro(?: e non oltre)?(?: il| l['’])?|by|on|scadenza)\s*:?\s*$/iu
  ],
  ['renewal', /(?<!\p{L})(?:rinnovo|si rinnova|rinnovat[oa]|rinnoverà|renewal|renews)(?!\p{L})[^.;\d]{0,30}$/iu],
  [
    'expiry',
    /(?<!\p{L})(?:scadenza|scade|scadrà|scadono|termina|valid[oa] fino al?|fino al|expires?|expiry(?: date)?|valid until|ends)(?!\p{L})[^.;\d]{0,30}$/iu
  ]
]

/** Between the word and the date, these say that the date is about something else. */
const OTHER =
  /\b(?:emess[oa]|firmat[oa]|stipulat[oa]|decorr\w+|dal|nat[oa]|concordare|riunione|issued|signed|from|since)\b/i

/** «alle ore 24 del»: a policy says the hour before the day. */
const HOUR = /(?:alle |dalle )?ore \d{1,2}(?:[.:]\d{2})?/gi

/** A heading of a sheet's column that holds deadlines. */
const COLUMN = /(?<!\p{L})(?:scaden\p{L}*|entro|rinnovo|due (?:date|by|on)|expir\p{L}*|deadlines?)(?!\p{L})/iu

const pad = (value: number): string => String(value).padStart(2, '0')
/** A date as `yyyy-MM-dd`. */
const keyOf = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** The day of a written date, or null when the calendar has no such day (30 February). */
function dayOf({ year, month, day }: FoundDate): string | null {
  const date = new Date(year, month, day)
  return date.getMonth() === month ? keyOf(date) : null
}

/** The name of a paper as a person would say it: no folder, no ending, no underscores. */
const paperName = (name: string): string =>
  (name.split('/').pop() ?? name)
    .replace(/\.[a-z\d]{2,5}$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim() || name

/** How a warranty says how long it is: «garanzia di 24 mesi», «2 anni di garanzia». */
const WARRANTY = [
  /\b(?:garanzia|warranty)\b[^.\n\d]{0,30}(\d{1,3})\s*(mesi|anni|anno|months?|years?)\b/gi,
  /\b(\d{1,3})\s*(mesi|anni|anno|months?|years?)[-\s](?:di\s+)?(?:garanzia|warranty)\b/gi
]
const PURCHASE =
  /\b(?:data (?:di |d['’])?acquisto|acquistat[oa] il|data (?:di )?consegna|consegnat[oa] il|purchased? (?:date|on))\s*:?\s*$/i

/**
 * When something was bought and when its warranty ends.
 *
 * @param text - a receipt, an invoice, a warranty
 * @returns the two days, `yyyy-MM-dd`, or null when the text does not say one purchase and one length
 * @example warrantyOf('Data di acquisto: 03/05/2025. Garanzia 24 mesi.') // { bought: '2025-05-03', end: '2027-05-03' }
 */
export function warrantyOf(text: string): { bought: string; end: string } | null {
  const lengths = new Set<number>()
  for (const form of WARRANTY)
    for (const [, count, unit] of text.matchAll(form))
      lengths.add(Number(count) * (/^(?:ann|year)/i.test(unit) ? 12 : 1))
  const bought = datesWritten(text).filter(({ at }) => PURCHASE.test(text.slice(Math.max(0, at - 40), at)))
  const days = new Set(bought.map(({ year, month, day }) => `${year}-${month}-${day}`))
  if (lengths.size !== 1 || days.size !== 1) return null
  const day = dayOf(bought[0])
  return day ? { bought: day, end: warrantyLastDay(day, [...lengths][0]) } : null
}

/**
 * The warranty of a document. What Fioca wrote on top of a receipt says more than the receipt, which may name other
 * lengths.
 *
 * @param text - the text of the document
 * @returns the two days, or null
 */
export const documentWarranty = (text: string): { bought: string; end: string } | null =>
  warrantyOf(text.split('\n\n')[0]) ?? warrantyOf(text)

/**
 * The last day of a warranty.
 *
 * @param day - when the thing was bought, `yyyy-MM-dd`
 * @param months - how long it lasts
 * @returns the day; one the last month does not have becomes its last one
 */
export function warrantyLastDay(day: string, months: number): string {
  const [year, month, date] = day.split('-').map(Number)
  const end = month - 1 + months
  return keyOf(new Date(year, end, Math.min(date, new Date(year, end + 1, 0).getDate())))
}

/** The dates of one piece that a word of deadline leads to. */
function ledTo(text: string): { date: FoundDate; kind: DeadlineKind }[] {
  let from = 0
  return datesWritten(text).flatMap((date) => {
    // Only what is between the date before and this one: a word leads to the nearest date.
    const sentences = text.slice(from, date.at).split(/\n|(?<=[.!?])\s+/)
    const before = sentences[sentences.length - 1].replace(HOUR, ' ')
    from = date.at + date.length
    const lead = LEADS.find(([, words]) => words.test(before))
    if (!lead) return []
    const between = before.slice(before.search(new RegExp(lead[1].source, 'iu')))
    return OTHER.test(between.replace(/^\S+/, '')) ? [] : [{ date, kind: lead[0] }]
  })
}

/**
 * The deadlines of a sheet: the dates in a column headed so, each with the first words of its line. A sheet without
 * such a heading is read a line at a time, as a label beside its date.
 */
function inSheet(rows: string[][]): { date: FoundDate; kind: DeadlineKind; what: string }[] {
  const dated = (cells: string[]) => cells.some((cell) => datesWritten(cell).length > 0)
  const head = rows.findIndex((cells) => cells.length > 1 && !dated(cells) && cells.some((cell) => COLUMN.test(cell)))
  // A heading stands above the lines it is about: «rinnovo da definire» in the middle of them is not one.
  const first = rows.findIndex(dated)
  if (head < 0 || (first >= 0 && head > first))
    return rows.flatMap((cells) => ledTo(cells.join(' ')).map((found) => ({ ...found, what: '' })))
  const columns = rows[head].flatMap((cell, index) => (COLUMN.test(cell) ? [index] : []))
  return rows.slice(head + 1).flatMap((cells) => {
    const what = cells.find((cell) => /\p{L}{2}/u.test(cell) && !datesWritten(cell).length)?.trim() ?? ''
    return columns.flatMap((index) =>
      datesWritten(cells[index] ?? '').map((date) => ({ date, kind: 'expiry' as const, what }))
    )
  })
}

/** Which kind says more, when a document names the same day twice. */
const WEIGHT: DeadlineKind[] = ['cancel', 'warranty', 'payment', 'renewal', 'expiry']

/** What stands before the words of a photographed paper in its document. ! Stored with it: it does not change. */
export const PAPER_WORDS = 'Testo della foto:'

/**
 * The deadlines of a document that are still to come.
 *
 * ! Of a photographed paper only what is above its words counts: there is the day the person confirmed, while the words
 * still hold the one that was read, maybe wrong.
 *
 * @param paper - the document, with its text
 * @param now - today
 * @returns them, from the nearest; each day once
 */
export function documentDeadlines(paper: ProjectDocument, now: Date): Deadline[] {
  const doc = { ...paper, text: paper.text.split(`\n\n${PAPER_WORDS}\n`)[0] }
  const today = keyOf(now)
  const last = keyOf(new Date(now.getFullYear(), now.getMonth() + DEADLINES_AHEAD_MONTHS, now.getDate()))
  const name = paperName(doc.name)
  const found: Deadline[] = []
  /** Adds a day, if it exists and is neither past nor too far. */
  const add = (day: string | null, kind: DeadlineKind, page: number | null, what = name) => {
    // A warranty may be long: whoever kept it wants to see it, however far.
    if (day && day >= today && (day <= last || kind === 'warranty'))
      found.push({ day, kind, what, document: doc.name, page })
  }
  const pieces = documentPieces(doc.text)
  // A novel has deadlines too, but none of them is of the person who reads it.
  if (/\.epub$/i.test(doc.name)) return []
  if (isSheetFile(doc.name, doc.text)) {
    for (const { rows } of sheetsOf({ name: doc.name, text: doc.text, cut: false }))
      for (const { date, kind, what } of inSheet(rows)) add(dayOf(date), kind, null, what || name)
  } else for (const { page, text } of pieces) for (const { date, kind } of ledTo(text)) add(dayOf(date), kind, page)
  /** The page of the first piece that says something. */
  const pageOf = (words: RegExp) => pieces.find(({ text }) => words.test(text))?.page ?? null
  const cancel = cancelDeadline(doc.text)
  if (cancel) add(keyOf(cancel.by), 'cancel', pageOf(/preavviso|disdetta|recesso|notice/i))
  const warranty = documentWarranty(doc.text)
  if (warranty) add(warranty.end, 'warranty', pageOf(/garanzia|warranty/i))

  const days = new Map<string, Deadline>()
  for (const item of found.sort((a, b) => WEIGHT.indexOf(a.kind) - WEIGHT.indexOf(b.kind))) {
    const key = `${item.day} ${item.what}`
    if (!days.has(key)) days.set(key, item)
  }
  return [...days.values()].sort((a, b) => a.day.localeCompare(b.day) || a.what.localeCompare(b.what, 'it'))
}

/**
 * The day of a reminder some days before a deadline.
 *
 * @param day - the deadline, `yyyy-MM-dd`
 * @param before - how many days before
 * @param now - today
 * @returns the day, or null when it is past or the deadline is not a day
 */
export function reminderDay(day: string, before: number, now: Date): string | null {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (!parts) return null
  const key = keyOf(new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]) - before))
  return key >= keyOf(now) ? key : null
}

/**
 * A day in words, with its year only when it is not this one.
 *
 * @param day - `yyyy-MM-dd`
 * @param locale - the language, such as `it-IT`
 * @param now - today
 * @returns for example «3 maggio 2028»
 */
export function dayWords(day: string, locale: string, now: Date, month: 'long' | 'short' = 'long'): string {
  const [year, at, date] = day.split('-').map(Number)
  return new Date(year, at - 1, date).toLocaleDateString(locale, {
    day: 'numeric',
    month,
    ...(year !== now.getFullYear() && { year: 'numeric' })
  })
}

/** How many days from today to a day, by the calendar. @param day `yyyy-MM-dd` */
export function daysTo(day: string, now: Date): number {
  const [year, month, date] = day.split('-').map(Number)
  return Math.round(
    (Date.UTC(year, month - 1, date) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000
  )
}

/** A deadline as the week sheet shows it: with its project, and the mark that takes it away. */
export type ListedDeadline = Deadline & { projectId: string; project: string; mark: string }

/** What came of a reminder. */
export type RemindOutcome = { ok: boolean; errore?: string }

/** The deadlines of the documents, only for the window: like the texts of the documents, they do not travel. */
export type DeadlinesApi = {
  deadlines?: {
    /** `reminders` says whether this computer has the Reminders app; elsewhere a file for the calendar opens. */
    list: () => Promise<{ items: ListedDeadline[]; reminders: boolean }>
    /** Takes one away because it is wrong, or brings it back. */
    hide: (mark: string, hidden: boolean) => Promise<void>
    /** Adds the reminder shown on screen. Called only by the click on «Add». */
    remind: (mark: string, before: number) => Promise<RemindOutcome>
  }
}
