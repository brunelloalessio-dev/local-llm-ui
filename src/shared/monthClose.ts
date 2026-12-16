/**
 * The month-end table, built from the project documents without a model.
 * Every piece of a document that talks about deadlines or payments is read, and a date counts only
 * when it falls this month or next. Nothing is filled in that the text does not say.
 */
import { MONTH_CLOSE_LABEL_MAX, MONTH_CLOSE_ROWS_MAX } from './limits'
import { cancelRows } from './cancelBy'
import { markSheetAmounts } from './sheetAmounts'
import { searchWords } from './memorySearch'
import { documentPieces, stem, terms, type DocumentHit, type ProjectDocument } from './projectDocuments'
import { oneLine } from './validate'

/** The words of the table, in the language of the screen. */
export type MonthCloseLabels = {
  intro: string
  what: string
  amount: string
  due: string
  document: string
  page: string
  missing: string
  fallback: string
  none: string
  /** The row worked out from a notice period. @param notice «60 giorni» @param expiry the date as dd/mm/yyyy */
  cancelBy: (notice: string, expiry: string) => string
  /** Said under the table when rows were left out: how many, and the date of the first one. */
  more: (count: number, from: string) => string
}

/** One line of the table. `amount` is null when the piece names a deadline and no sum. */
export type MonthCloseRow = {
  what: string
  amount: string | null
  due: string
  document: string
  page: number | null
  /** Year, month and day packed, so the rows can be ordered. Not shown. */
  order: number
  /** A day to act by, not a payment: there is no sum to be missing. */
  noSum?: true
}

/** A document with none of these words, in its name or text, is not about money or deadlines. */
const TOPIC_WORDS =
  'scadenza scadenze scade scadono pagamento pagare entro rinnovo disdetta premio rata canone abbonamento ' +
  'polizza fattura bolletta subscription payment renewal deadline due invoice'
const TOPIC_STEMS = new Set(TOPIC_WORDS.split(' ').flatMap((word) => searchWords(word).map(stem)))

/** Month names, Italian and English, with their number from 0. */
export const MONTH_INDEX: Record<string, number> = {
  gennaio: 0,
  febbraio: 1,
  marzo: 2,
  aprile: 3,
  maggio: 4,
  giugno: 5,
  luglio: 6,
  agosto: 7,
  settembre: 8,
  ottobre: 9,
  novembre: 10,
  dicembre: 11,
  january: 0,
  february: 1,
  march: 2,
  april: 3,
  may: 4,
  june: 5,
  july: 6,
  august: 7,
  september: 8,
  october: 9,
  november: 10,
  december: 11
}

const MONTH_NAMES = Object.keys(MONTH_INDEX).join('|')

/** A day named in a piece, and where in the text it was. */
export type FoundDate = { year: number; month: number; day: number; at: number; length: number; label: string }

/** A sum of money named in a piece. */
type FoundAmount = { label: string; at: number }

/**
 * Whether a day is in the month of `now` or the month after.
 *
 * @param year - the year of the day
 * @param month - the month, 0 to 11
 * @param now - the day the closing is for
 * @returns true for this month and the next
 */
export function inWindow(year: number, month: number, now: Date): boolean {
  const thisMonth = now.getMonth()
  const nextMonth = (thisMonth + 1) % 12
  const nextYear = thisMonth === 11 ? now.getFullYear() + 1 : now.getFullYear()
  return (year === now.getFullYear() && month === thisMonth) || (year === nextYear && month === nextMonth)
}

/**
 * The dates written in a piece that fall this month or next.
 *
 * @param text - one piece
 * @param now - the day the closing is for
 * @returns the dates, in the order they were written
 */
const datesIn = (text: string, now: Date): FoundDate[] =>
  datesWritten(text).filter((date) => inWindow(date.year, date.month, now))

/**
 * Every date written in a text, of any year.
 *
 * @param text - any text
 * @returns the dates, in the order they were written
 */
export function datesWritten(text: string): FoundDate[] {
  const found: FoundDate[] = []
  // «1° gennaio» and «1st January» are the same day as «1 gennaio».
  const named = new RegExp(`(\\d{1,2})(?:\\s?[°º]|st|nd|rd|th)?\\s+(${MONTH_NAMES})\\s+(\\d{4})`, 'gi')
  for (const match of text.matchAll(named)) {
    const month = MONTH_INDEX[match[2].toLowerCase()]
    const day = Number(match[1])
    const year = Number(match[3])
    if (day < 1 || day > 31) continue
    found.push({ year, month, day, at: match.index ?? 0, length: match[0].length, label: match[0] })
  }
  /** Adds a date written in figures, unless it is not a day or overlaps one already found. */
  const add = (match: RegExpExecArray, day: number, month: number, year: number) => {
    const at = match.index
    if (month < 0 || month > 11 || day < 1 || day > 31) return
    if (found.some((date) => at < date.at + date.length && at + match[0].length > date.at)) return
    found.push({ year, month, day, at, length: match[0].length, label: match[0] })
  }
  // «15/12/2026», and «15/12/26» for a year of this century.
  for (const match of text.matchAll(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4}|\d{2})\b/g)) {
    const year = Number(match[3])
    add(match, Number(match[1]), Number(match[2]) - 1, match[3].length === 2 ? 2000 + year : year)
  }
  // «2026-12-15»: how the date cells of an Excel sheet are read.
  for (const match of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g))
    add(match, Number(match[3]), Number(match[2]) - 1, Number(match[1]))
  return found.sort((a, b) => a.at - b.at)
}

/** A number as money is written: «1.847,30», «1,200.50», «480.50», «480». */
const NUMBER = '(?:\\d{1,3}(?:\\.\\d{3})+(?:,\\d{2})?|\\d{1,3}(?:,\\d{3})+(?:\\.\\d{2})?|\\d+(?:[.,]\\d{2})?)'
/** Not the end of a date or of a longer number. */
const BEFORE = '(?<![\\d/]|\\d[.,\\s-])'
const AFTER = '(?![\\d/]|[.,]\\d)'
/** «€ 480», «euro 480» and «480 euro»: each way on its own, so one symbol between two numbers gives two sums. */
const AMOUNT_FORMS = [
  `(?:€|\\beuro\\b|\\bEUR\\b)\\s*${BEFORE}${NUMBER}${AFTER}`,
  `${BEFORE}${NUMBER}\\s*(?:€|euro\\b|EUR\\b)`
]

/** Dates of any year, in figures or with the month by name: their digits are never money. */
const ANY_DATE = new RegExp(
  `\\b\\d{4}-\\d{2}-\\d{2}\\b|\\b\\d{1,2}[/.]\\d{1,2}[/.](?:\\d{4}|\\d{2})\\b|\\b(?:${MONTH_NAMES})\\s+\\d{4}\\b`,
  'gi'
)

/**
 * The sums written next to «euro» or «€». A bare number is not money. When a symbol could belong
 * to two numbers, both are returned and the row says the sum is missing.
 *
 * @param text - one piece
 * @returns the sums, in the order they were written
 */
function amountsIn(text: string): FoundAmount[] {
  // Same length, so the positions stay those of the text.
  const bare = text.replace(ANY_DATE, (date) => '|'.repeat(date.length))
  const found = AMOUNT_FORMS.flatMap((form) =>
    [...bare.matchAll(new RegExp(form, 'gi'))].map((match) => ({
      at: match.index,
      end: match.index + match[0].length,
      label: match[0].replace(/\s+/g, ' ').trim()
    }))
  ).sort((a, b) => a.at - b.at)
  // «€ 480 €» is one number read from both sides.
  const digits = (sum: { at: number; end: number }) => bare.slice(sum.at, sum.end).search(/\d/) + sum.at
  return [...new Map(found.map((sum) => [digits(sum), { label: sum.label, at: sum.at }])).values()]
}

/**
 * A short name for the row: the sentence, without the sum and the date.
 *
 * @param sentence - the sentence the row comes from
 * @param amount - the sum, when there is one
 * @param due - the date as written
 * @param fallback - the word used when nothing else is left
 * @returns the label
 */
function labelOf(sentence: string, amount: string | null, due: string, fallback: string): string {
  let text = sentence
  if (amount) text = text.replace(amount, ' ')
  text = text.replace(due, ' ')
  text = text.replace(/\b(scadenza|rinnovo|disdetta|pagamento|payment|renewal|deadline)\b/gi, ' ')
  text = oneLine(text.replace(/[,:;.]+/g, ' '), MONTH_CLOSE_LABEL_MAX)
  return text.length >= 3 ? text : fallback
}

/**
 * The sentences of a piece. A line break starts a new one, and so does a full stop.
 *
 * @param text - the piece
 * @returns the sentences
 */
function sentences(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
}

/**
 * One row from a sentence, or from the whole piece when the date and the sum are not in the same sentence.
 *
 * @param text - the sentence or the piece
 * @param due - the date it names
 * @param amount - the sum, or null
 * @param hit - the piece the search found
 * @param fallback - the label when nothing else is left
 * @returns the row
 */
function rowFrom(
  text: string,
  due: FoundDate,
  amount: string | null,
  hit: DocumentHit,
  fallback: string
): MonthCloseRow {
  return {
    what: labelOf(text, amount, due.label, fallback),
    amount,
    due: due.label,
    document: hit.name,
    page: hit.page,
    order: due.year * 10_000 + (due.month + 1) * 100 + due.day
  }
}

/**
 * The rows one piece can give. A sentence with a date and a sum is a row. A date with no sum
 * still is, and the sum is marked missing: it is not guessed from another document.
 *
 * @param hit - the piece the search found
 * @param now - the day the closing is for
 * @param fallback - the label when the sentence is only a date and a sum
 * @returns the rows
 */
function rowsOf(hit: DocumentHit, now: Date, fallback: string): MonthCloseRow[] {
  const dates = datesIn(hit.text, now)
  if (!dates.length) return []
  const rows: MonthCloseRow[] = []
  // The date itself, not its index: a sentence and the whole piece count the same day from different places.
  const seen = new Set<string>()
  const key = (due: FoundDate) => `${due.year}-${due.month}-${due.day}-${due.label}`
  // Two lines of a sheet can fall on the same day: each sentence gives its own rows.
  for (const sentence of sentences(hit.text)) {
    const dues = datesIn(sentence, now)
    const sums = amountsIn(sentence)
    // One sum can name one day. Two dates, or two sums, leave the amount out rather than guess.
    const amount = dues.length === 1 && sums.length === 1 ? sums[0].label : null
    for (const due of dues) {
      seen.add(key(due))
      rows.push(rowFrom(sentence, due, amount, hit, fallback))
    }
  }
  for (const due of dates) {
    if (seen.has(key(due))) continue
    seen.add(key(due))
    rows.push(rowFrom(hit.text, due, null, hit, fallback))
  }
  return rows
}

/**
 * Every piece of the documents that are about deadlines or payments. Not the best pieces of a
 * search: a long sheet names «scadenza» only in its header, and its other lines count too.
 *
 * @param documents - the project's documents
 * @returns the pieces, with their document and page
 */
function piecesOf(documents: ProjectDocument[]): DocumentHit[] {
  return documents
    .filter((doc) => terms(`${doc.name}\n${doc.text}`).some((word) => TOPIC_STEMS.has(word)))
    .flatMap((doc) => documentPieces(markSheetAmounts(doc.text)).map((piece) => ({ name: doc.name, ...piece })))
}

/**
 * All the rows of the closing, earliest date first. A line written twice is one row.
 *
 * @param documents - the project's documents
 * @param now - the day the closing is for
 * @param fallback - the label when a sentence is only a date and a sum
 * @returns the rows
 */
export function monthCloseRows(
  documents: ProjectDocument[],
  now: Date,
  labels: Pick<MonthCloseLabels, 'fallback' | 'cancelBy'>
): MonthCloseRow[] {
  const rows = [
    ...piecesOf(documents).flatMap((hit) => rowsOf(hit, now, labels.fallback)),
    ...cancelRows(documents, now, labels.cancelBy)
  ]
  const unique = new Map(rows.map((row) => [JSON.stringify(row), row]))
  return [...unique.values()].sort((a, b) => a.order - b.order || a.document.localeCompare(b.document, 'it'))
}

/** A table cell: the pipe would break the row. */
const cell = (value: string): string => value.replace(/\|/g, '/').replace(/\s+/g, ' ').trim()

/**
 * The closing as a markdown table, or a line when the documents name no deadline this month or next.
 * At most `MONTH_CLOSE_ROWS_MAX` rows, and a line under the table says how many were left out.
 *
 * @param documents - the project's documents
 * @param now - the day the closing is for
 * @param labels - the words of the table
 * @returns the text of the answer
 */
export function monthCloseText(documents: ProjectDocument[], now: Date, labels: MonthCloseLabels): string {
  const all = monthCloseRows(documents, now, labels)
  const rows = all.slice(0, MONTH_CLOSE_ROWS_MAX)
  const left = all.slice(MONTH_CLOSE_ROWS_MAX)
  if (!rows.length) return `${labels.intro}\n\n${labels.none}`
  const head = [labels.what, labels.amount, labels.due, labels.document, labels.page]
  const lines = [
    `| ${head.join(' | ')} |`,
    `| ${head.map(() => '---').join(' | ')} |`,
    ...rows.map(
      (row) =>
        `| ${cell(row.what)} | ${cell(row.amount ?? (row.noSum ? '—' : labels.missing))} | ${cell(row.due)} | ${cell(row.document)} | ${row.page ?? labels.missing} |`
    )
  ]
  const table = `${labels.intro}\n\n${lines.join('\n')}`
  return left.length ? `${table}\n\n${labels.more(left.length, left[0].due)}` : table
}
