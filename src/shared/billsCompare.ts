/**
 * Puts the bills side by side and says what changed. The rule is all here, and the model only explains it.
 *
 * What a day costs is taken apart, so that a longer bill is not a dearer one. With «price» = (total − fixed) ÷ use:
 * use counts for (use now − use before) × price before, price for (price now − price before) × use now, the fixed part
 * for the rest. The three make the whole difference. When one of the two does not say its fixed part, the price has
 * it inside for both.
 */
import type { Bill, BillKind } from './bills'
import { roundEuros, yearAhead, type YearAhead } from './billsYear'
import { centsText } from './expenses'
import { BILL_FIRM_MAX, BILLS_MAX, DOCUMENT_NAME_MAX } from './limits'
import { boundedText, isObject, oneLine } from './validate'

/** What moved the cost most, in the direction it went. */
export type BillCause = 'price' | 'use' | 'fixed' | 'same'

/** The last bill against another one: euros a day more or less, and how much of it is due to each part. */
export type BillChange = {
  cause: BillCause
  /** The bill of a year before, or the one just before. */
  against: 'year' | 'before'
  /** The last day of the two bills. */
  from: string
  to: string
  day: number
  price: number
  use: number
  fixed: number
}

export type BillGroup = {
  kind: BillKind
  bills: (Bill & { project?: string })[]
  change?: BillChange
  /** What the next twelve months should cost, or why it cannot be said. */
  year?: YearAhead
}
export type BillsFound = { groups: BillGroup[] }

const DAY = 86_400_000
/** The same months of another year: how far, in days, the end may be from a year before. */
const YEAR_ROOM = 25
/** Under this part of what a day costs, nothing really changed. */
const SAME = 0.03

/** How many days a bill covers, both ends in. */
const daysOf = ({ from, to }: { from: string; to: string }): number => (Date.parse(to) - Date.parse(from)) / DAY + 1

/** A bill with all that a comparison needs. */
type Whole = Bill & Required<Pick<Bill, 'period' | 'use' | 'total'>>
/** Whether a bill says its period, its use and its total, and is not a settlement. */
const isWhole = (bill: Bill): bill is Whole =>
  Boolean(bill.period && bill.use && bill.use.amount > 0 && bill.total && !bill.settled)

/** The difference of one day between two bills, taken apart. */
function changeOf(last: Whole, first: Whole, against: BillChange['against']): BillChange {
  const known = last.fixed && first.fixed
  /** Use of a day, price of a unit and fixed part of a day, in euros. */
  const parts = (bill: Whole) => {
    const days = daysOf(bill.period)
    const fixed = known ? bill.fixed!.cents / 100 : 0
    return {
      use: bill.use.amount / days,
      price: (bill.total.cents / 100 - fixed) / bill.use.amount,
      fixed: fixed / days
    }
  }
  const [now, then] = [parts(last), parts(first)]
  const use = (now.use - then.use) * then.price
  const price = (now.price - then.price) * now.use
  const fixed = now.fixed - then.fixed
  const day = use + price + fixed
  const before = then.use * then.price + then.fixed
  const causes = { price, use, fixed }
  const [cause] = (Object.keys(causes) as (keyof typeof causes)[]).sort(
    (a, b) => (causes[b] - causes[a]) * Math.sign(day)
  )
  return {
    cause: Math.abs(day) < before * SAME ? 'same' : cause,
    against,
    from: first.period.to,
    to: last.period.to,
    day,
    price,
    use,
    fixed
  }
}

/** Which bill the last one is compared with: the same months a year before, or the one just before. */
function changeIn(bills: Bill[]): BillChange | undefined {
  const whole = bills.filter(isWhole)
  const last = whole.at(-1)
  if (!last) return undefined
  const others = whole.slice(0, -1).filter((bill) => bill.period.to < last.period.to)
  const [year] = others
    .filter((bill) => Math.abs((Date.parse(last.period.to) - Date.parse(bill.period.to)) / DAY - 365) <= YEAR_ROOM)
    .slice(-1)
  const first = year ?? others.at(-1)
  return first && changeOf(last, first, year ? 'year' : 'before')
}

/**
 * The bills by supply, from the oldest, with what changed.
 *
 * @param bills - as they were read
 * @param now - today, for the year ahead
 * @returns the groups, or null when there are not two bills
 */
export function compareBills(bills: BillGroup['bills'], now = new Date()): BillsFound | null {
  // The same bill attached and in the project is one.
  const seen = new Set<string>()
  const each = bills.filter(({ kind, period, total, document }) => {
    const key = period && total ? `${kind} ${period.from} ${period.to} ${total.cents}` : `${kind} ${document}`
    return !seen.has(key) && seen.add(key)
  })
  if (each.length < 2) return null
  const end = (bill: Bill) => bill.period?.to ?? ''
  const groups = (['light', 'gas'] as const).flatMap((kind): BillGroup[] => {
    const own = each.filter((bill) => bill.kind === kind).sort((a, b) => end(a).localeCompare(end(b)))
    if (!own.length) return []
    const [change, year] = [changeIn(own), yearAhead(own, now)]
    return [{ kind, bills: own.slice(-BILLS_MAX), ...(change && { change }), ...(year && { year }) }]
  })
  return { groups }
}

/** Euros of a unit, everything in it: total ÷ use. Null without one of the two. @param bill - the bill */
export const unitPrice = ({ total, use, settled }: Bill): number | null =>
  total && use && use.amount > 0 && !settled ? total.cents / 100 / use.amount : null

/** A number with a comma and a fixed number of decimals. */
const decimals = (value: number, digits: number): string => value.toFixed(digits).replace('.', ',')
/** `yyyy-MM-dd` as `dd/MM/yyyy`; empty stays empty. */
const dayText = (key = ''): string => key.split('-').reverse().join('/')

/** The words of the grid: the supplies, the headings, and what marks a settlement. */
export type BillsWords = { kinds: Record<BillKind, string>; head: string[]; yes: string }

/**
 * The card as plain cells, for the sheet, the Excel file and the collection.
 *
 * @param found - the bills
 * @param words - the headings
 * @returns the rows, heading first; an empty cell is a figure the bill does not say
 */
export function billsGrid(found: BillsFound, words: BillsWords): string[][] {
  // ! Text read from a document must not run as a formula once in a sheet.
  const safe = (text: string) => (/^[=+\-@]/.test(text) ? `'${text}` : text)
  return [
    words.head,
    ...found.groups.flatMap(({ kind, bills }) =>
      bills.map((bill) => {
        const price = unitPrice(bill)
        return [
          words.kinds[kind],
          safe(bill.firm),
          dayText(bill.period?.from),
          dayText(bill.period?.to),
          bill.use ? String(bill.use.amount).replace('.', ',') : '',
          bill.use?.unit ?? '',
          bill.total ? centsText(bill.total.cents) : '',
          price === null ? '' : decimals(price, 3),
          bill.fixed ? centsText(bill.fixed.cents) : '',
          bill.settled ? words.yes : '',
          safe(bill.document)
        ]
      })
    )
  ]
}

const KIND_NAMES: Record<BillKind, string> = { light: 'Luce', gas: 'Gas' }
const CAUSE_NAMES: Record<Exclude<BillCause, 'same'>, string> = {
  price: 'il prezzo',
  use: 'il consumo',
  fixed: 'la quota fissa'
}

/** The next twelve months, for the model. */
const yearForModel = (year: YearAhead): string =>
  'cents' in year
    ? `Stima dei prossimi 12 mesi, con i consumi dell’ultimo anno al prezzo dell’ultima bolletta: circa ${roundEuros(year.cents)} euro.`
    : 'missing' in year
      ? `Per stimare un anno servono altri ${year.missing} mesi di bollette: non fare stime.`
      : 'old' in year
        ? 'Le bollette sono vecchie: non fare stime dei prossimi mesi.'
        : 'Ci sono bollette di due forniture negli stessi mesi: non fare stime.'

/**
 * What the model reads of the comparison, to explain it. In Italian, as all that goes to the model.
 *
 * @param found - the bills
 * @returns the figures and what changed
 */
export function billsForModel(found: BillsFound): string {
  const signed = (value: number) => `${value < 0 ? '−' : '+'}${decimals(Math.abs(value), 2)}`
  const lines = found.groups.flatMap(({ kind, bills, change, year }) => [
    `${KIND_NAMES[kind]}:`,
    ...bills.map((bill) => {
      const price = unitPrice(bill)
      const parts = [
        bill.period ? `dal ${dayText(bill.period.from)} al ${dayText(bill.period.to)}` : 'periodo non trovato',
        bill.use ? `${String(bill.use.amount).replace('.', ',')} ${bill.use.unit}` : 'consumo non trovato',
        bill.total ? `totale ${centsText(bill.total.cents)} euro` : 'totale non trovato',
        price !== null && `${decimals(price, 3)} euro per ${bill.use?.unit}`,
        bill.fixed ? `quota fissa ${centsText(bill.fixed.cents)} euro` : 'quota fissa non trovata',
        bill.settled && 'ha un conguaglio: fuori dal confronto'
      ]
      return `- ${bill.document}: ${parts.filter(Boolean).join(', ')}`
    }),
    change
      ? change.cause === 'same'
        ? `Al giorno costa come prima (${signed(change.day)} euro).`
        : `Al giorno costa ${signed(change.day)} euro rispetto alla bolletta ${change.against === 'year' ? 'di un anno prima' : 'precedente'}: ` +
          `è ${change.day > 0 ? 'salito' : 'sceso'} soprattutto ${CAUSE_NAMES[change.cause]} ` +
          `(prezzo ${signed(change.price)}, consumo ${signed(change.use)}, quota fissa ${signed(change.fixed)}).`
      : 'Non ci sono due bollette complete da confrontare.',
    ...(year ? [yearForModel(year)] : [])
  ])
  return (
    `Bollette lette e confrontate da Fioca, che ne mostra già la tabella sotto la risposta:\n${lines.join('\n')}\n` +
    'Spiega in due o tre frasi cosa è cambiato, con questi numeri; se chiede quanto spenderà, usa la stima. Non rifare la tabella né i conti, e non dire i dati non trovati.'
  )
}

/** A figure saved on a card, with its page. */
const onPage = (value: unknown): { page: number | null } | null =>
  isObject(value) && (value.page === null || Number.isSafeInteger(value.page))
    ? { page: value.page as number | null }
    : null

/** A saved account number with its page, or undefined: without it the card is still right. */
function accountFrom(value: unknown): Bill['account'] {
  const page = onPage(value)
  if (!page || !isObject(value)) return undefined
  const what = (['client', 'contract', 'pod', 'pdr'] as const).find((known) => known === value.what)
  const code = oneLine(value.code, BILL_FIRM_MAX)
  return what && code ? { what, code, ...page } : undefined
}

/** A saved bill, checked, or null when something is wrong. */
function billFrom(value: unknown, kind: BillKind): BillGroup['bills'][number] | null {
  if (!isObject(value) || value.kind !== kind) return null
  const document = oneLine(value.document, DOCUMENT_NAME_MAX)
  if (!document) return null
  const day = (key: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(boundedText(key, 10)) ? (key as string) : '')
  /** A sum in cents with its page; undefined when it is not there, null when it is wrong. */
  const cents = (sum: unknown) => {
    if (sum === undefined) return undefined
    const page = onPage(sum)
    return page && Number.isSafeInteger((sum as { cents: unknown }).cents)
      ? { cents: (sum as { cents: number }).cents, ...page }
      : null
  }
  const [total, fixed] = [cents(value.total), cents(value.fixed)]
  const { period, use } = value
  const [periodPage, usePage] = [onPage(period), onPage(use)]
  if (total === null || fixed === null || (period && !periodPage) || (use && !usePage)) return null
  if (isObject(period) && (!day(period.from) || !day(period.to))) return null
  if (isObject(use) && (!Number.isFinite(use.amount) || !['kWh', 'Smc'].includes(use.unit as string))) return null
  const project = boundedText(value.project, 80)
  const account = accountFrom(value.account)
  return {
    kind,
    firm: oneLine(value.firm, BILL_FIRM_MAX),
    document,
    ...(isObject(period) && periodPage && { period: { from: day(period.from), to: day(period.to), ...periodPage } }),
    ...(isObject(use) && usePage && { use: { amount: use.amount as number, unit: use.unit as string, ...usePage } }),
    ...(total && { total }),
    ...(fixed && { fixed }),
    ...(account && { account }),
    ...(value.settled === true && { settled: true as const }),
    ...(project && { project })
  }
}

/**
 * Checks a saved card. What changed is worked out again from its bills.
 *
 * @param value - what the file held
 * @param now - today, for the year ahead
 * @returns it, or undefined when something is wrong
 */
export function billsFrom(value: unknown, now = new Date()): BillsFound | undefined {
  if (!isObject(value) || !Array.isArray(value.groups) || value.groups.length > 2) return undefined
  const bills = value.groups.flatMap((group) => {
    if (!isObject(group) || !Array.isArray(group.bills) || group.bills.length > BILLS_MAX) return [null]
    const kind = group.kind === 'gas' ? 'gas' : 'light'
    return group.bills.map((bill) => billFrom(bill, kind))
  })
  return bills.includes(null) ? undefined : (compareBills(bills as BillGroup['bills'], now) ?? undefined)
}
