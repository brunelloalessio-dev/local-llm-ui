/**
 * The month-end table, built from the project documents without a model.
 * Dates and amounts are taken only from the pieces the word search finds, and only when the
 * date falls this month or next. Nothing is filled in that the text does not say.
 */
import { MONTH_CLOSE_LABEL_MAX, MONTH_CLOSE_ROWS_MAX } from './limits'
import { buildDocumentIndex, searchDocuments, type DocumentHit, type ProjectDocument } from './projectDocuments'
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
}

/** Words the search looks for. The same search the sheet uses, a few times. */
const QUERIES = ['scadenza pagamento', 'rinnovo disdetta', 'premio rata canone', 'abbonamento subscription']

const MONTH_INDEX: Record<string, number> = {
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
type FoundDate = { year: number; month: number; day: number; at: number; length: number; label: string }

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
function inWindow(year: number, month: number, now: Date): boolean {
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
function datesIn(text: string, now: Date): FoundDate[] {
  const found: FoundDate[] = []
  const named = new RegExp(`(\\d{1,2})\\s+(${MONTH_NAMES})\\s+(\\d{4})`, 'gi')
  for (const match of text.matchAll(named)) {
    const month = MONTH_INDEX[match[2].toLowerCase()]
    const day = Number(match[1])
    const year = Number(match[3])
    if (day < 1 || day > 31 || !inWindow(year, month, now)) continue
    found.push({ year, month, day, at: match.index ?? 0, length: match[0].length, label: match[0] })
  }
  const numeric = /\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/g
  for (const match of text.matchAll(numeric)) {
    const day = Number(match[1])
    const month = Number(match[2]) - 1
    const year = Number(match[3])
    const at = match.index ?? 0
    if (month < 0 || month > 11 || day < 1 || day > 31 || !inWindow(year, month, now)) continue
    if (found.some((date) => at < date.at + date.length && at + match[0].length > date.at)) continue
    found.push({ year, month, day, at, length: match[0].length, label: match[0] })
  }
  return found.sort((a, b) => a.at - b.at)
}

/**
 * The sums written next to «euro» or «€». A bare number is not money.
 *
 * @param text - one piece
 * @returns the sums, in the order they were written
 */
function amountsIn(text: string): FoundAmount[] {
  const pattern = /€\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{2})?|\b(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{2})?\s*(?:euro|€)/gi
  return [...text.matchAll(pattern)].map((match) => ({
    label: match[0].replace(/\s+/g, ' ').trim(),
    at: match.index ?? 0
  }))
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
  for (const sentence of sentences(hit.text)) {
    const dues = datesIn(sentence, now)
    const sums = amountsIn(sentence)
    // One sum can name one day. Two dates, or two sums, leave the amount out rather than guess.
    const amount = dues.length === 1 && sums.length === 1 ? sums[0].label : null
    for (const due of dues) {
      if (seen.has(key(due))) continue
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
 * The pieces the word search finds in the documents, each one once.
 *
 * @param documents - the project's documents
 * @returns the pieces
 */
function piecesOf(documents: ProjectDocument[]): DocumentHit[] {
  const index = buildDocumentIndex(documents)
  const seen = new Set<string>()
  const pieces: DocumentHit[] = []
  for (const query of QUERIES) {
    for (const hit of searchDocuments(index, query)) {
      const key = `${hit.name}\0${hit.page ?? ''}\0${hit.text}`
      if (seen.has(key)) continue
      seen.add(key)
      pieces.push(hit)
    }
  }
  return pieces
}

/**
 * The rows of the closing, earliest date first. At most `MONTH_CLOSE_ROWS_MAX`.
 *
 * @param documents - the project's documents
 * @param now - the day the closing is for
 * @param fallback - the label when a sentence is only a date and a sum
 * @returns the rows
 */
export function monthCloseRows(documents: ProjectDocument[], now: Date, fallback: string): MonthCloseRow[] {
  const rows = piecesOf(documents).flatMap((hit) => rowsOf(hit, now, fallback))
  return rows
    .sort((a, b) => a.order - b.order || a.document.localeCompare(b.document, 'it'))
    .slice(0, MONTH_CLOSE_ROWS_MAX)
}

/** A table cell: the pipe would break the row. */
const cell = (value: string): string => value.replace(/\|/g, '/').replace(/\s+/g, ' ').trim()

/**
 * The closing as a markdown table, or a line when the documents name no deadline this month or next.
 *
 * @param documents - the project's documents
 * @param now - the day the closing is for
 * @param labels - the words of the table
 * @returns the text of the answer
 */
export function monthCloseText(documents: ProjectDocument[], now: Date, labels: MonthCloseLabels): string {
  const rows = monthCloseRows(documents, now, labels.fallback)
  if (!rows.length) return `${labels.intro}\n\n${labels.none}`
  const head = [labels.what, labels.amount, labels.due, labels.document, labels.page]
  const lines = [
    `| ${head.join(' | ')} |`,
    `| ${head.map(() => '---').join(' | ')} |`,
    ...rows.map(
      (row) =>
        `| ${cell(row.what)} | ${cell(row.amount ?? labels.missing)} | ${cell(row.due)} | ${cell(row.document)} | ${row.page ?? labels.missing} |`
    )
  ]
  return `${labels.intro}\n\n${lines.join('\n')}`
}
