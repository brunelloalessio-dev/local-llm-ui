/**
 * The spending that comes back in a bank statement (CSV or Excel): subscriptions, bills, a yearly policy. The program
 * finds and adds up; the model only explains. Logic only.
 */
import { parseCsv } from './exact/formats'
import { centsText } from './expenses'
import { RECURRING_AMOUNT_MAX, RECURRING_HEAD_ROWS, RECURRING_MAX, RECURRING_NAME_MAX } from './limits'
import { cellNumber, isSheetFile, sheetsOf, type Sheet, type SheetFile } from './sheetSum'
import { cellDate } from './tableSort'
import { boundedText, isObject, oneLine } from './validate'

/** How often a charge comes back, in months. */
export const RECURRING_EVERY = [1, 2, 3, 6, 12] as const
export type RecurringEvery = (typeof RECURRING_EVERY)[number]

/** A charge that comes back. Money is in cents, days are `yyyy-MM-dd`. */
export type RecurringRow = {
  name: string
  every: RecurringEvery
  /** How many times it is in the statement. */
  times: number
  average: number
  last: string
  /** What it costs in a year at the price of now; 0 for one that ended. */
  yearly: number
  /** It costs more than it did. */
  rise?: { from: number; to: number }
  /** It stopped coming well before the end of the statement. */
  ended?: true
}

/** What a statement says: its first and last day, the charges that come back, and their cost in a year. */
export type RecurringSpending = { from: string; to: string; rows: RecurringRow[]; yearly: number; cut?: true }

/** One movement of money out of the account. */
type Charge = { day: number; cents: number; text: string }

const DAY = 86_400_000
/** The shortest and the longest wait between two charges, in days, for each period. */
const WAIT: Record<RecurringEvery, [number, number]> = {
  1: [26, 36],
  2: [54, 68],
  3: [83, 99],
  6: [170, 196],
  12: [345, 385]
}

const DATE_HEAD = /\bdata\b|\bdate\b|\bgiorno\b/i
const TEXT_HEAD = /descri|causale|operazion|dettagli|beneficiar|esercente|description|details|payee|merchant|narrative/i
const OUT_HEAD = /addebit|\bdare\b|uscit|debit|paid out|withdraw/i
const IN_HEAD = /accredit|\bavere\b|entrat|credit|paid in|deposit/i
const SUM_HEAD = /import|amount|ammontare|\beuro?\b/i

/** From this part of negative amounts on, the minus means money going out. */
const SIGNED_SHARE = 0.25

/** Words of the bank around the name of who is paid. */
const NOISE = new Set(
  (
    'pagamento pagamenti pos carta carte addebito addebiti diretto sdd sepa core rid bonifico favore disposizione ' +
    'mandato fattura fatt rif numero num nr cod codice operazione contactless acquisto presso del della di da a su il ' +
    'la per con in eur euro srl spa s.p.a s.r.l card payment direct debit purchase to from the of ref'
  ).split(' ')
)
/** Cash is not a service that comes back. */
const CASH = /preliev|bancomat atm|cash withdrawal/i

/** The words of a movement that say who was paid. */
const nameWords = (text: string): string[] =>
  text
    .split(/[^\p{L}\d.&'’*]+/u)
    .map((word) => word.replace(/^[.*'’]+|[.*'’]+$/g, ''))
    .filter((word) => word.length > 1 && !/\d/.test(word) && !NOISE.has(word.toLowerCase()))

const titled = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
const dayText = (day: number): string => new Date(day).toISOString().slice(0, 10)
const mean = (values: number[]): number => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)

/** The sheets of a file. A CSV is split where most of its lines are, as banks write lines of their own on top. */
function statementSheets(file: SheetFile): Sheet[] {
  if (file.text.startsWith('Foglio ')) return sheetsOf(file)
  const count = (sign: string) => file.text.split(sign).length
  const [separator] = [';', '\t', ','].sort((a, b) => count(b) - count(a))
  // An amount in Italian has a comma of its own: with as many semicolons as lines, those are the columns.
  const semicolons = count(';') > file.text.split('\n').length
  return [{ name: '', rows: parseCsv(file.text, semicolons ? ';' : separator).rows, italian: true }]
}

/** The number of a cell, with the minus some banks put after it or write long. */
function amountOf(cell: string, italian: boolean): number | null {
  const text = cell.trim().replace(/[−–]/g, '-').replace(/^\+/, '')
  return cellNumber(text.endsWith('-') ? `-${text.slice(0, -1).trim()}` : text, italian)
}

/** Where the columns of a statement are, or null when a row is not its heading. */
function columnsOf(cells: string[]): { date: number; text: number[]; out: number; sum: number } | null {
  const date = cells.findIndex((cell) => DATE_HEAD.test(cell))
  const text = cells.flatMap((cell, index) => (TEXT_HEAD.test(cell) && !DATE_HEAD.test(cell) ? [index] : []))
  const sum = cells.findIndex(
    (cell) => SUM_HEAD.test(cell) && !OUT_HEAD.test(cell) && !IN_HEAD.test(cell) && !DATE_HEAD.test(cell)
  )
  // «Data addebito» is a day, not money.
  const out = cells.findIndex((cell) => OUT_HEAD.test(cell) && !DATE_HEAD.test(cell))
  return date < 0 || !text.length || (sum < 0 && out < 0) ? null : { date, text, out, sum }
}

/** The movements of a sheet, or null when it is not a statement. `all` are its days, income too. */
function chargesOf(sheet: Sheet): { charges: Charge[]; all: number[] } | null {
  const head = sheet.rows.slice(0, RECURRING_HEAD_ROWS).findIndex((cells) => columnsOf(cells))
  const columns = head < 0 ? null : columnsOf(sheet.rows[head])
  if (!columns) return null
  const moves = sheet.rows.slice(head + 1).flatMap((cells) => {
    const day = cellDate((cells[columns.date] ?? '').trim().split(/\s/)[0])
    const amount = amountOf(cells[columns.out >= 0 ? columns.out : columns.sum] ?? '', sheet.italian)
    if (day === null) return []
    return [{ day, amount, text: columns.text.map((index) => cells[index] ?? '').join(' ') }]
  })
  // In a column of its own spending has any sign. With one column it is what is negative. The list of a card has only
  // spending, written as positive, and now and then a refund: a few negatives do not turn it round.
  const sums = moves.flatMap(({ amount }) => (amount ? [amount] : []))
  const signed = columns.out < 0 && sums.filter((amount) => amount < 0).length >= sums.length * SIGNED_SHARE
  const charges = moves.flatMap(({ day, amount, text }) =>
    amount &&
    (columns.out >= 0 || signed === amount < 0) &&
    Math.abs(amount) <= RECURRING_AMOUNT_MAX &&
    !CASH.test(text)
      ? [{ day, cents: Math.round(Math.abs(amount) * 100), text }]
      : []
  )
  return { charges, all: moves.map(({ day }) => day) }
}

/** How often some charges come, or null when they do not come back at regular times. */
function periodOf(charges: Charge[]): RecurringEvery | null {
  const waits = charges.slice(1).map(({ day }, index) => (day - charges[index].day) / DAY)
  const amounts = charges.map(({ cents }) => cents)
  const spread = Math.max(...amounts) / Math.min(...amounts)
  for (const every of RECURRING_EVERY) {
    const [least, most] = WAIT[every]
    const off = waits.filter((wait) => wait < least || wait > most)
    // Two are enough only for a year, and only for about the same sum.
    if (charges.length < (every === 12 ? 2 : 3) || (every === 12 && spread > 1.3)) continue
    // One month skipped in a long row does not break it.
    const skipped = every === 1 && charges.length >= 5 && off.length === 1 && off[0] >= 54 && off[0] <= 68
    if ((off.length && !skipped) || (every === 1 && spread > 4)) continue
    return every
  }
  return null
}

/** Charges of about the same sum, together. */
function bySum(charges: Charge[]): Charge[][] {
  const groups: Charge[][] = []
  for (const charge of [...charges].sort((a, b) => a.cents - b.cents)) {
    const last = groups[groups.length - 1]
    if (last && charge.cents <= last[0].cents * 1.02) last.push(charge)
    else groups.push([charge])
  }
  return groups.map((group) => group.sort((a, b) => a.day - b.day))
}

/** The line of some charges that come back. @param end the last day of the statement */
function rowOf(charges: Charge[], every: RecurringEvery, end: number): RecurringRow {
  const amounts = charges.map(({ cents }) => cents)
  const last = charges[charges.length - 1]
  // A price that changes now and then, or a bill that is different every time.
  const steps = amounts.filter((cents, index) => index > 0 && cents !== amounts[index - 1]).length
  const fixed = steps <= Math.max(1, Math.floor(amounts.length / 4))
  const third = Math.max(1, Math.floor(amounts.length / 3))
  const [from, to] = fixed ? [amounts[0], last.cents] : [mean(amounts.slice(0, third)), mean(amounts.slice(-third))]
  const ended = (end - last.day) / DAY > WAIT[every][1] * 1.5
  const words = nameWords(last.text).map(titled)
  return {
    name: words.slice(0, 5).join(' ').slice(0, RECURRING_NAME_MAX),
    every,
    times: charges.length,
    average: mean(amounts),
    last: dayText(last.day),
    yearly: ended ? 0 : (fixed ? last.cents : mean(amounts)) * (12 / every),
    ...(to > from * (fixed ? 1 : 1.05) && { rise: { from, to } }),
    ...(ended && { ended: true as const })
  }
}

/**
 * The charges that come back in some statements.
 *
 * @param files - the spreadsheets, as Fioca read them
 * @returns them, the most expensive in a year first; null when none of the files is a statement
 */
export function recurringIn(files: SheetFile[]): RecurringSpending | null {
  const seen = new Set<string>()
  const charges: Charge[] = []
  const days: number[] = []
  let found = false
  let cut = false
  for (const file of files.filter(({ name, text }) => isSheetFile(name, text))) {
    const before = new Set(seen)
    for (const sheet of statementSheets(file)) {
      const read = chargesOf(sheet)
      if (!read) continue
      found = true
      cut ||= file.cut
      for (const day of read.all) days.push(day)
      for (const charge of read.charges) {
        const key = `${charge.day} ${charge.cents} ${charge.text}`
        // Two statements that overlap have the same movement; twice in one file it was paid twice.
        if (before.has(key)) continue
        seen.add(key)
        charges.push(charge)
      }
    }
  }
  if (!found || !days.length) return null
  const [from, to] = days.reduce(([low, high], day) => [Math.min(low, day), Math.max(high, day)], [Infinity, -Infinity])
  const byName = new Map<string, Charge[]>()
  for (const charge of charges.sort((a, b) => a.day - b.day)) {
    const key = nameWords(charge.text).slice(0, 2).join(' ').toLowerCase()
    if (key) byName.set(key, [...(byName.get(key) ?? []), charge])
  }
  const rows = [...byName.values()].flatMap((group) => {
    const every = periodOf(group)
    if (every) return [rowOf(group, every, to)]
    // The same shop may be paid for two things: each sum on its own.
    return bySum(group).flatMap((same) => {
      const period = periodOf(same)
      return period ? [rowOf(same, period, to)] : []
    })
  })
  rows.sort((a, b) => Number(a.ended ?? false) - Number(b.ended ?? false) || b.yearly - a.yearly)
  const kept = rows.slice(0, RECURRING_MAX)
  return {
    from: dayText(from),
    to: dayText(to),
    rows: kept,
    yearly: kept.reduce((sum, row) => sum + row.yearly, 0),
    ...(cut && { cut: true as const })
  }
}

/**
 * What the model has to know when a bank statement comes with a message: that the program finds what comes back. It
 * goes with the message, not in the instructions every chat pays for.
 *
 * @param documents - the documents of the message
 * @returns the note, or an empty text when nothing in them comes back
 */
export function recurringNote(documents: { nome: string; testo: string; tagliato?: boolean }[]): string {
  const found = recurringIn(
    documents.map(({ nome, testo, tagliato }) => ({ name: nome, text: testo, cut: tagliato === true }))
  )
  if (!found?.rows.length) return ''
  return (
    '\n\n[Nota di Fioca, non dell’utente] È un estratto conto. Per abbonamenti, bollette e altre spese che tornano chiama ' +
    'somma_colonne con operazione «ricorrenti»: non cercarle a occhio e non scrivere un blocco «spese».'
  )
}

/** The words of the grid. */
export type RecurringWords = {
  name: string
  every: string
  average: string
  last: string
  yearly: string
  total: string
  ended: string
  months: (every: RecurringEvery) => string
}

/**
 * The card as plain cells, for the sheet, the Excel file and the collection.
 *
 * @param spending - what was found
 * @param words - the headings
 * @returns the rows, with the heading first and the total last
 */
export function recurringGrid(spending: RecurringSpending, words: RecurringWords): string[][] {
  // ! Text read from a statement must not run as a formula once in a sheet.
  const safe = (text: string) => (/^[=+\-@]/.test(text) ? `'${text}` : text)
  return [
    [words.name, words.every, words.average, words.last, words.yearly],
    ...spending.rows.map((row) => [
      safe(row.name),
      words.months(row.every),
      centsText(row.average),
      row.last.split('-').reverse().join('/'),
      row.ended ? words.ended : centsText(row.yearly)
    ]),
    [words.total, '', '', '', centsText(spending.yearly)]
  ]
}

/**
 * Checks a saved card.
 *
 * @param value - what the file held
 * @returns it, or undefined when something is wrong
 */
export function recurringFrom(value: unknown): RecurringSpending | undefined {
  if (!isObject(value) || !Array.isArray(value.rows) || value.rows.length > RECURRING_MAX) return undefined
  const cents = (item: unknown): item is number => Number.isSafeInteger(item) && (item as number) >= 0
  const day = (item: unknown): string => (/^\d{4}-\d{2}-\d{2}$/.test(boundedText(item, 10)) ? (item as string) : '')
  const rows = value.rows.map((row): RecurringRow | null => {
    if (!isObject(row)) return null
    const every = RECURRING_EVERY.find((months) => months === row.every)
    const name = oneLine(row.name, RECURRING_NAME_MAX)
    const { times, average, yearly, rise } = row
    if (!every || !name || !day(row.last) || !cents(times) || !cents(average) || !cents(yearly)) return null
    return {
      name,
      every,
      times,
      average,
      last: day(row.last),
      yearly,
      ...(isObject(rise) && cents(rise.from) && cents(rise.to) && { rise: { from: rise.from, to: rise.to } }),
      ...(row.ended === true && { ended: true as const })
    }
  })
  if (rows.includes(null) || !day(value.from) || !day(value.to) || !cents(value.yearly)) return undefined
  return {
    from: day(value.from),
    to: day(value.to),
    rows: rows as RecurringRow[],
    yearly: value.yearly,
    ...(value.cut === true && { cut: true as const })
  }
}
