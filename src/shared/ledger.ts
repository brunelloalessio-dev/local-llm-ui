/**
 * «Quaderno delle spese» and «Le mie cose» (23/12/2026): what was spent in a year, and what was bought with its warranty,
 * from the papers kept in every project. The program adds up what was already read of them, without a model. Logic only.
 * ! The total is the sum of the lines on screen. What stays out of it is listed below, each with its reason.
 */
import type { DocumentFacts, FactKind } from './documentFacts'
import { nameFor } from './dossier'
import { centsText } from './expenses'
import { fold } from './memorySearch'

/** A document of any project, as much as the ledger needs of it. ! Its text does not travel. */
export type LedgerDocument = {
  projectId: string
  project: string
  name: string
  facts?: DocumentFacts
  /** When the thing was bought and when its warranty ends, `yyyy-MM-dd`. */
  warranty?: { bought: string; end: string }
  /** Never read, and it names some money: reading it may add a line. */
  money?: true
}

/** The documents of every project, only for the window: like their texts, what they say does not travel. */
export type LedgerApi = { ledger?: { read: () => Promise<LedgerDocument[]> } }

export const CATEGORIES = ['bills', 'shopping', 'insurance', 'other'] as const
export type LedgerCategory = (typeof CATEGORIES)[number]
const CATEGORY_OF: Record<FactKind, LedgerCategory> = {
  bill: 'bills',
  receipt: 'shopping',
  policy: 'insurance',
  contract: 'insurance',
  letter: 'other',
  other: 'other'
}

/** One thing spent. `day` is empty when its paper does not say when. */
export type LedgerLine = {
  projectId: string
  project: string
  document: string
  page: number | null
  what: string
  cents: number
  day: string
  category: LedgerCategory
  /** Why it is not in the total. For a double, `twin` is the document already counted. */
  out?: 'undated' | 'later' | 'double'
  twin?: string
}

/** Something bought. */
export type LedgerThing = Pick<LedgerLine, 'projectId' | 'project' | 'document' | 'what'> & {
  cents: number | null
  bought: string
  end: string
}

/** The same payment may be on a bill, by its last day, and on its receipt: how many days apart. A month is another bill. */
const SAME_PAYMENT_DAYS = 20

const pad = (value: number): string => String(value).padStart(2, '0')
const keyOf = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const apart = (a: string, b: string): number => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000

/** Whether two names say the same thing: «Luce» and «Bolletta della luce», not «Luce» and «Acqua». */
const alike = (a: string, b: string): boolean => {
  const words = (text: string) =>
    (fold(text).match(/\p{L}{3,}/gu) ?? []).filter((word) => !/^(?:bollett[ae]|fattura|della|del|bill)$/.test(word))
  const others = new Set(words(b))
  return words(a).some((word) => others.has(word))
}

/** Whether two sums are the same money. What is not counted for it is shown, with the reason. */
function samePayment(a: LedgerLine, b: LedgerLine): boolean {
  if (a.cents !== b.cents) return false
  if (a.day === b.day) return true
  if (apart(a.day, b.day) > SAME_PAYMENT_DAYS) return false
  // A bill or a policy with its receipt; or the same bill kept twice, once by its date and once by its last day.
  const receipts = [a, b].filter(({ category }) => category === 'shopping').length
  const dues = [a, b].filter(({ category }) => category === 'bills' || category === 'insurance').length
  return (receipts === 1 && dues === 1) || (dues === 2 && a.category === b.category && alike(a.what, b.what))
}

/**
 * Every sum of every document, the latest first.
 *
 * @param documents - what is known of them
 * @param now - today: what is still to pay is not spent
 * @returns the lines; those with `out` are not to be added up
 */
export function ledgerLines(documents: LedgerDocument[], now: Date): LedgerLine[] {
  const today = keyOf(now)
  const lines: LedgerLine[] = []
  for (const { projectId, project, name, facts } of documents) {
    const seen = new Set<string>()
    for (const { what, cents, day, page } of facts?.sums ?? []) {
      // The same line written twice by one paper is one.
      const key = `${cents} ${day} ${what.toLowerCase()}`
      if (seen.has(key)) continue
      seen.add(key)
      const line = { projectId, project, document: name, page, what: nameFor(what, name), cents, day }
      lines.push({ ...line, category: CATEGORY_OF[facts?.kind ?? 'other'] })
    }
  }
  lines.sort((a, b) => b.day.localeCompare(a.day) || a.what.localeCompare(b.what))
  const counted: LedgerLine[] = []
  // From the oldest, so that a bill still to pay does not take the place of the receipt already there.
  return [...lines]
    .reverse()
    .map((line): LedgerLine => {
      if (!line.day) return { ...line, out: 'undated' }
      const twin = counted.find((other) => samePayment(line, other))
      if (twin) return { ...line, out: 'double', twin: twin.document }
      if (line.day > today) return { ...line, out: 'later' }
      counted.push(line)
      return line
    })
    .reverse()
}

/** What the page shows: a year, and maybe one month (from 1) or one category of it. */
export type LedgerFilter = { year: number; month?: number; category?: LedgerCategory }

/** A year of spending. */
export type LedgerYear = {
  /** The lines to show, and their sum. */
  rows: LedgerLine[]
  cents: number
  /** The twelve months of the category chosen, in cents. */
  months: number[]
  /** The categories with something in this year. */
  categories: LedgerCategory[]
  /** The lines of this year that are not in the total, and those without a day, which belong to no year. */
  out: LedgerLine[]
}

/**
 * One year of the ledger.
 *
 * @param lines - from `ledgerLines`
 * @param filter - what to show
 * @returns the lines with their sum, and what stays out
 */
export function ledgerYear(lines: LedgerLine[], { year, month, category }: LedgerFilter): LedgerYear {
  const own = lines.filter(({ day }) => day.startsWith(`${year}-`))
  const counted = own.filter(({ out }) => !out)
  const chosen = counted.filter((line) => !category || line.category === category)
  const monthOf = ({ day }: LedgerLine) => Number(day.slice(5, 7))
  const total = (some: LedgerLine[]) => some.reduce((sum, { cents }) => sum + cents, 0)
  const rows = chosen.filter((line) => !month || monthOf(line) === month)
  return {
    rows,
    cents: total(rows),
    months: Array.from({ length: 12 }, (_, index) => total(chosen.filter((line) => monthOf(line) === index + 1))),
    categories: CATEGORIES.filter((known) => counted.some((line) => line.category === known)),
    out: [...own.filter(({ out }) => out), ...lines.filter(({ day }) => !day)]
  }
}

/** The years with something in them, the latest first; this one is always there. */
export const ledgerYears = (lines: LedgerLine[], now: Date): number[] =>
  [...new Set([now.getFullYear(), ...lines.flatMap(({ day }) => (day ? [Number(day.slice(0, 4))] : []))])].sort(
    (a, b) => b - a
  )

/**
 * The things bought that have a warranty, the latest first. The same one kept twice is one.
 *
 * @param documents - what is known of the documents
 * @returns the things
 */
export function ledgerThings(documents: LedgerDocument[]): LedgerThing[] {
  const seen = new Set<string>()
  return documents
    .flatMap(({ projectId, project, name, facts, warranty }): LedgerThing[] => {
      if (!warranty) return []
      // The biggest sum of its paper is the thing: beside it there may be the delivery.
      const [sum] = [...(facts?.sums ?? [])].sort((a, b) => b.cents - a.cents)
      const thing = { projectId, project, document: name, what: nameFor(sum?.what ?? '', name) }
      return [{ ...thing, cents: sum?.cents ?? null, ...warranty }]
    })
    .filter(({ what, bought }) => {
      const key = `${what.toLowerCase()} ${bought}`
      return !seen.has(key) && Boolean(seen.add(key))
    })
    .sort((a, b) => b.bought.localeCompare(a.bought) || a.what.localeCompare(b.what))
}

/** The headings of the sheet and the names of the categories. */
export type LedgerWords = { head: string[]; categories: Record<LedgerCategory, string> }

/**
 * The lines on screen as cells.
 *
 * @param rows - the lines
 * @param words - the headings
 * @returns the cells, heading first
 */
export function ledgerGrid(rows: LedgerLine[], words: LedgerWords): string[][] {
  // ! Text read from a document must not run as a formula once in a sheet.
  const safe = (text: string) => (/^[=+\-@]/.test(text) ? `'${text}` : text)
  return [
    words.head,
    ...rows.map(({ day, what, category, project, cents, document }) => [
      day.split('-').reverse().join('/'),
      safe(what),
      words.categories[category],
      safe(project),
      centsText(cents),
      safe(document)
    ])
  ]
}
