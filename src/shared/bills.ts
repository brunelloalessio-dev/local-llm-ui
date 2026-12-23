/**
 * Reads the bills of light and gas: period, use, total and fixed part, each with the page it is on. The program reads
 * them, without a model. ! A figure that is not there, or is there in two ways, stays empty: never a guess.
 */
import { textPages } from './documentCitations'
import { readAmount } from './expenses'
import { BILL_FIRM_MAX } from './limits'
import { datesWritten, MONTH_INDEX, type FoundDate } from './monthClose'
import { oneLine } from './validate'

export type BillKind = 'light' | 'gas'

export type AccountKind = 'client' | 'contract' | 'pod' | 'pdr'

/** Where a figure is: its page, or null in a text without pages. */
type OnPage<T> = T & { page: number | null }

/** One bill. Money is in cents, days are `yyyy-MM-dd`; what is missing was not found. */
export type Bill = {
  kind: BillKind
  firm: string
  document: string
  period?: OnPage<{ from: string; to: string }>
  use?: OnPage<{ amount: number; unit: string }>
  total?: OnPage<{ cents: number }>
  fixed?: OnPage<{ cents: number }>
  /** The number that says which customer, contract or meter it is, to write to the firm with. */
  account?: OnPage<{ what: AccountKind; code: string }>
  /** It also settles the months before: its total says nothing of this period. */
  settled?: true
}

/** What makes a document a bill, together with a total to pay. */
const BILL =
  /\bbollett[ae]\b|\bfornitura\b|\bservizio (?:gas|elettric)|energia elettrica|gas naturale|\b(?:electricity|gas|energy) bill\b/i
const LIGHT = /\bkwh\b|\benergia elettrica\b|\bluce\b|\belectricity\b/gi
const GAS = /\bsmc\b|\bgas\b/gi

/** The words before each figure, the ones that say it best first. */
const TOTAL = [
  /\btotale (?:della )?bolletta\b/gi,
  /\b(?:totale|importo) da pagare\b/gi,
  /\btotale fattura\b/gi,
  /\b(?:total )?amount due\b|\btotal to pay\b/gi
]
const USE = [
  /\bconsum[oi] (?:total[ei] )?(?:fatturat[oi]|(?:de|ne)l periodo|effettiv[oi])|\b(?:kwh|smc) (?:consumati|fatturati)|\benergia (?:consumata|fatturata)|\benergy used\b/gi,
  /\btotale consum[oi]\b|\bconsum[oi] total[ei]\b/gi,
  /\bquota (?:per )?consumi\b/gi,
  /\bconsum[oi]\b(?! annu)/gi
]
const FIXED = [/\bquot[ae] fiss[ae](?: e (?:quota )?potenza)?\b/gi, /\b(?:standing|fixed) charge\b/gi]
/** The words before each account number, the one a firm asks first at the top. */
const ACCOUNTS: [AccountKind, RegExp][] = [
  ['client', /\bcodice cliente\b|\bcustomer (?:code|number)\b/gi],
  ['contract', /\b(?:numero|codice|n[.°]) (?:di |del )?contratto\b|\bcontratto n[.°]|\bcontract (?:no\.?|number)/gi],
  ['pod', /\b(?:codice )?pod\b/gi],
  ['pdr', /\b(?:codice )?pdr\b/gi]
]
const CODE = /^\s*[:.]?\s*(?=[A-Z0-9/-]*\d)([A-Z0-9][A-Z0-9/-]{4,23})(?![\w/-])/i
const SETTLED = [/\bconguagli[oa]?\b|\bricalcol[oi]\b/gi]
const SETTLED_BILL = /\b(?:bolletta|fattura) di conguaglio\b/i

/** Between a label and its figure, these say that the figure is about something else. */
const OTHER =
  /\b(?:quot[ae]|consum\w+|impost[ae]|iva|accis[ae]|trasporto|totale|importo|canone|annu\w+|medi[oa]|giornalier\w+|mensil\w+)\b/i
/** How far from its label a figure may be. */
const REACH = 90
/** A sum, with the minus a credit has before or after the sign of the euro. */
const AMOUNT =
  /([-−]\s*)?(?:€|euro|eur)?\s*([-−]\s*)?(\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2}|\d+\.\d{2})(?![\d,]|\.\d)\s*(?:€|euro|eur)?(\s*\/)?/gi
const USED = /^[^\d]{0,40}(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)\s*(kwh|smc|sm3|m3|m³|mc)\b/i

type Page = { page: number | null; text: string }

/**
 * The one value some labels lead to: the first label that says something decides, and it must always say the same.
 *
 * @param pages - the text by page
 * @param labels - the words before the figure, the best first
 * @param read - reads the figure in the text after a label
 * @returns the value with its page, or undefined
 */
function only<T>(pages: Page[], labels: RegExp[], read: (after: string) => T | null): OnPage<T> | undefined {
  for (const label of labels) {
    const found = pages.flatMap(({ page, text }) =>
      [...text.matchAll(label)].flatMap((match) => {
        const from = match.index + match[0].length
        const value = read(text.slice(from, from + REACH))
        return value === null ? [] : [{ ...value, page }]
      })
    )
    if (!found.length) continue
    const values = new Set(found.map(({ page: _page, ...value }) => JSON.stringify(value)))
    return values.size === 1 ? found[0] : undefined
  }
  return undefined
}

/** The sum of money after a label. A price by the month or by the unit («10,00 €/mese») is not it. */
function moneyAfter(after: string): { cents: number } | null {
  for (const match of after.matchAll(AMOUNT)) {
    if (OTHER.test(after.slice(0, match.index))) return null
    if (match[4]) continue
    // A credit: nothing was spent, and it is no measure of the price.
    if (match[1] || match[2]) return null
    const amount = readAmount(match[3])
    return amount === null ? null : { cents: Math.round(amount * 100) }
  }
  return null
}

/**
 * A sum of money in a text, after the first of some labels that has one.
 *
 * @param text - the text
 * @param labels - the words before the sum, the best first; each with the `g` flag
 * @returns the cents, or null when it is not there or is there in two ways
 */
export const moneyIn = (text: string, labels: RegExp[]): number | null =>
  only([{ page: null, text }], labels, moneyAfter)?.cents ?? null

/** @param text - the words of a bill @returns the total to pay in cents, or null when it is not there or is there in two ways */
export const billTotal = (text: string): number | null => moneyIn(text, TOTAL)

/** The first account number found, by the order of `ACCOUNTS`; undefined when none is there, or two differ. */
function accountOf(pages: Page[]): Bill['account'] {
  for (const [what, label] of ACCOUNTS) {
    const found = only(pages, [label], (after) => {
      const code = CODE.exec(after)?.[1]
      return code ? { what, code } : null
    })
    if (found) return found
  }
  return undefined
}

/** What was used, after a label, when it is of this supply. */
const useAfter =
  (kind: BillKind) =>
  (after: string): { amount: number; unit: string } | null => {
    const match = USED.exec(after)
    if (!match || OTHER.test(after.slice(0, match[0].length - match[1].length - match[2].length))) return null
    const light = /kwh/i.test(match[2])
    const amount = readAmount(match[1])
    return amount === null || light !== (kind === 'light') ? null : { amount, unit: light ? 'kWh' : 'Smc' }
  }

const pad = (value: number): string => String(value).padStart(2, '0')
const keyOf = (year: number, month: number, day: number): string => `${year}-${pad(month + 1)}-${pad(day)}`
const dateKey = ({ year, month, day }: FoundDate): string => keyOf(year, month, day)

const MONTHS = Object.keys(MONTH_INDEX).join('|')
/** «dicembre 2025 - gennaio 2026», «gennaio/febbraio 2026», «marzo 2026». */
const MONTH_SPAN = new RegExp(
  `\\b(?:periodo|fornitura|bimestre|competenza|bolletta)\\b[^\\d.]{0,30}?\\b(${MONTHS})(?: (\\d{4}))?(?: ?(?:-|–|/|a|e) ?(${MONTHS}))?(?: (\\d{4}))?\\b`,
  'gi'
)

/** The periods a page names between two days; `sure` when the word «periodo» leads to them. */
function daySpans(text: string): { from: string; to: string; sure: boolean }[] {
  const dates = datesWritten(text)
  return dates.slice(1).flatMap((to, index) => {
    const from = dates[index]
    const between = text.slice(from.at + from.length, to.at)
    const before = text.slice(Math.max(0, from.at - 50), from.at)
    if (!/^\s*(?:al|a|to|-|–|—)\s*$/i.test(between) || /annu|lettur|valid/i.test(before)) return []
    const sure = /\bperiodo\b/i.test(before)
    return sure || /\b(?:dal|from)\s*$/i.test(before) ? [{ from: dateKey(from), to: dateKey(to), sure }] : []
  })
}

/** The periods a page names by their months. */
function monthSpans(text: string): { from: string; to: string }[] {
  return [...text.matchAll(MONTH_SPAN)].flatMap(([, first, firstYear, second, secondYear]) => {
    const start = MONTH_INDEX[first.toLowerCase()]
    const end = second ? MONTH_INDEX[second.toLowerCase()] : start
    const endYear = Number(secondYear ?? firstYear)
    if (!endYear || (second && !secondYear)) return []
    const startYear = Number(firstYear ?? (start > end ? endYear - 1 : endYear))
    return [{ from: keyOf(startYear, start, 1), to: keyOf(endYear, end, new Date(endYear, end + 1, 0).getDate()) }]
  })
}

/** The period of a bill, when the text names only one. */
function periodOf(pages: Page[]): Bill['period'] {
  const days = pages.flatMap(({ page, text }) => daySpans(text).map((span) => ({ ...span, page })))
  const sure = days.filter((span) => span.sure)
  // «Periodo: gennaio - febbraio» says it better than any two dates.
  const months = () => pages.flatMap(({ page, text }) => monthSpans(text).map((span) => ({ ...span, page })))
  const named = sure.length ? [] : months()
  const found = sure.length ? sure : named.length ? named : days
  if (new Set(found.map(({ from, to }) => `${from} ${to}`)).size !== 1) return undefined
  const [{ from, to, page }] = found
  return from < to ? { from, to, page } : undefined
}

/** The firm on a bill: the first name that ends as a company does. */
function firmOf(text: string): string {
  const match = /((?:\p{Lu}[\p{L}&'’]*\s+){1,4})S\.?\s?(?:p\.?\s?A|r\.?\s?l)\b/u.exec(text)
  return oneLine(match?.[1], BILL_FIRM_MAX)
}

/**
 * What a document says as a bill.
 *
 * @param document - its name and its text
 * @returns a bill, two when it is of light and gas together, none when it is not a bill
 */
export function readBill({ name, text }: { name: string; text: string }): Bill[] {
  if (!BILL.test(text) || !TOTAL.some((label) => text.search(label) >= 0)) return []
  const pages: Page[] = textPages(text)
  // A date is never money or use: «entro il 30.03.2026» goes, and what is around it stays where it was.
  const plain = pages.map(({ page, text: whole }) => {
    let rest = whole
    for (const { at, length } of datesWritten(whole))
      rest = rest.slice(0, at) + ' '.repeat(length) + rest.slice(at + length)
    return { page, text: rest }
  })
  const uses = (['light', 'gas'] as const).map((kind) => ({ kind, use: only(plain, USE, useAfter(kind)) }))
  const read = uses.filter(({ use }) => use)
  // Without what was used, the words of the document say what it is of, if they are of one supply.
  const [light, gas] = [text.match(LIGHT)?.length ?? 0, text.match(GAS)?.length ?? 0]
  const supplies = read.length
    ? read
    : light === gas
      ? []
      : uses.filter(({ kind }) => (kind === 'light') === light > gas)
  const period = periodOf(pages)
  // ! Light and gas on one bill: the total is of both, and belongs to neither.
  const alone = supplies.length === 1
  const total = alone ? only(plain, TOTAL, moneyAfter) : undefined
  const fixed = alone ? only(plain, FIXED, moneyAfter) : undefined
  const account = accountOf(plain)
  const settled =
    SETTLED_BILL.test(text) ||
    plain.some((page) =>
      [...page.text.matchAll(SETTLED[0])].some(
        ({ index, 0: word }) =>
          (moneyAfter(page.text.slice(index + word.length, index + word.length + REACH))?.cents ?? 0) > 0
      )
    )
  return supplies.map(({ kind, use }) => ({
    kind,
    firm: firmOf(text),
    document: name,
    ...(period && { period }),
    ...(use && { use }),
    ...(total && { total }),
    ...(fixed && { fixed }),
    ...(account && { account }),
    ...(settled && { settled: true as const })
  }))
}

/** @param text - what the person wrote @returns whether it is about bills of light or gas */
export const asksForBills = (text: string): boolean =>
  /\bbollett[ae]\b|\b(?:electricity|gas|energy|utility) bills?\b/i.test(text)
