/**
 * The last day to cancel: from «disdetta con preavviso di 60 giorni» and the date the contract ends.
 * Worked out only when a document names one notice and one end date, so nothing is guessed.
 */
import { datesWritten, inWindow, type FoundDate, type MonthCloseRow } from './monthClose'
import type { ProjectDocument } from './projectDocuments'

/** Numbers often written in words in a notice clause. */
const WORDS: Record<string, number> = {
  uno: 1,
  un: 1,
  due: 2,
  tre: 3,
  quattro: 4,
  sei: 6,
  quindici: 15,
  trenta: 30,
  quarantacinque: 45,
  sessanta: 60,
  novanta: 90,
  one: 1,
  two: 2,
  three: 3,
  six: 6,
  thirty: 30,
  sixty: 60,
  ninety: 90
}

const COUNT = `(\\d{1,3}|${Object.keys(WORDS).join('|')})(?:\\s*\\([^)]{1,20}\\))?`
const UNIT = '(giorni|mesi|mese|days?|months?)'

/** «preavviso di almeno 60 (sessanta) giorni», «60 giorni prima della scadenza», «30 days' notice». */
const NOTICE_FORMS = [
  new RegExp(`\\b(?:preavviso|disdetta|recesso|notice)\\b[^.\\n]{0,80}?\\b${COUNT}\\s+${UNIT}\\b`, 'gi'),
  new RegExp(`\\b${COUNT}\\s+${UNIT}\\s+(?:di preavviso|prima della (?:data di )?scadenza)`, 'gi'),
  new RegExp(`\\b${COUNT}[\\s-]+${UNIT}['’]?\\s+(?:written )?notice\\b`, 'gi')
]

/** «entro 14 giorni dalla firma» is a right of withdrawal from the start, not a notice before the end. */
const FROM_START =
  /^[^.\n]{0,30}?\b(?:dalla (?:firma|sottoscrizione|consegna|stipula|conclusione|ricezione|data (?:di acquisto|del contratto))|dall['’]acquisto|(?:from|of|after) (?:signing|signature|delivery|purchase|receipt))\b/i

/** A sentence with one of these says when the contract ends. */
const END_WORDS = /\b(scadenza|scade|scadr[àa]|termina|rinnovo|expires?|expiry|ends|renewal)\b/i

/** A notice period: how many, and whether they are months. */
type Notice = { count: number; months: boolean; label: string }

/**
 * The notice periods a document names, each once.
 *
 * @param text - the document
 * @returns them, at most one when the document is clear
 */
function noticesIn(text: string): Notice[] {
  const found = new Map<string, Notice>()
  for (const form of NOTICE_FORMS)
    for (const match of text.matchAll(form)) {
      const count = WORDS[match[1].toLowerCase()] ?? Number(match[1])
      if (FROM_START.test(text.slice((match.index ?? 0) + match[0].length))) continue
      const months = /^(mes|month)/i.test(match[2])
      if (count > 0) found.set(`${count}-${months}`, { count, months, label: `${count} ${match[2]}` })
    }
  return [...found.values()]
}

/**
 * The end dates a document names, each day once.
 *
 * @param text - the document
 * @returns the dates of the sentences that speak of the end
 */
function endsIn(text: string): FoundDate[] {
  const found = new Map<string, FoundDate>()
  for (const sentence of text.split(/\n+|(?<=[.!?])\s+/).filter((part) => END_WORDS.test(part)))
    for (const date of datesWritten(sentence)) found.set(`${date.year}-${date.month}-${date.day}`, date)
  return [...found.values()]
}

/**
 * The day one notice before the end. Months are counted back on the calendar, and a day the month
 * does not have becomes its last: three months before 31 May is 28 February.
 *
 * @param end - when the contract ends
 * @param notice - the notice period
 * @returns the last day to send it
 */
function dayBefore(end: FoundDate, notice: Notice): Date {
  if (!notice.months) return new Date(end.year, end.month, end.day - notice.count)
  const month = end.month - notice.count
  const last = new Date(end.year, month + 1, 0).getDate()
  return new Date(end.year, month, Math.min(end.day, last))
}

/** A day as `dd/mm/yyyy`. */
const written = (date: Date): string =>
  [date.getDate(), date.getMonth() + 1].map((part) => String(part).padStart(2, '0')).join('/') +
  `/${date.getFullYear()}`

/** The last day to cancel a contract, with the notice and the end date it comes from. */
export type CancelDeadline = { by: Date; expiry: Date; notice: string }

/**
 * The last day to cancel, from what a contract says.
 *
 * @param text - the contract
 * @returns the day, or null when the text does not name one notice and one end date: nothing is guessed
 * @example cancelDeadline('Scadenza 01/03/2027. Preavviso di 60 giorni.') // by: 31 December 2026
 */
export function cancelDeadline(text: string): CancelDeadline | null {
  const notices = noticesIn(text)
  const ends = endsIn(text)
  if (notices.length !== 1 || ends.length !== 1) return null
  const [end] = ends
  return {
    by: dayBefore(end, notices[0]),
    expiry: new Date(end.year, end.month, end.day),
    notice: notices[0].label
  }
}

/**
 * The rows of the month-end table for the contracts that can still be cancelled: the last day must
 * fall this month or next and not be past, even when the contract ends much later.
 *
 * @param documents - the project's documents
 * @param now - the day the closing is for
 * @param label - the words of the row, from the notice and the end date
 * @returns at most one row per document
 */
export function cancelRows(
  documents: ProjectDocument[],
  now: Date,
  label: (notice: string, expiry: string) => string
): MonthCloseRow[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return documents.flatMap((doc) => {
    const found = cancelDeadline(doc.text)
    if (!found) return []
    const { by, expiry, notice } = found
    if (by < today || !inWindow(by.getFullYear(), by.getMonth(), now)) return []
    return [
      {
        what: label(notice, written(expiry)),
        amount: null,
        due: written(by),
        document: doc.name,
        page: null,
        order: by.getFullYear() * 10_000 + (by.getMonth() + 1) * 100 + by.getDate(),
        noSum: true as const
      }
    ]
  })
}
