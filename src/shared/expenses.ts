import { EXPENSE_AMOUNT_MAX, EXPENSE_CATEGORY_MAX, EXPENSE_ROWS_MAX, EXPENSE_TEXT_MAX } from './limits'
import { boundedText, isObject, oneLine } from './validate'

/** One expense the model found in a document. The amount is in cents so that sums stay exact. */
export type ExpenseRow = { date: string; what: string; category: string; cents: number }

/** The sum of one category. */
export type ExpenseTotal = { category: string; cents: number }

/** A table of expenses described as data. The program adds it up; the model never gives a total. */
export type Expenses = {
  title: string
  rows: ExpenseRow[]
  totals: ExpenseTotal[]
  totalCents: number
  /** How many rows the model wrote that could not be used: no description, no readable amount, too large. */
  skipped: number
}

/**
 * An amount as a document writes it: a number, or text such as «1.234,56», «€ 1.234» or «12.5».
 *
 * @param value - not trusted
 * @returns the amount in euros, or null when it is not one
 */
export function readAmount(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const text = boundedText(value, 40).replace(/[€\s]/g, '')
  // With both signs the last one is the decimal: «1.234,56» and «1,234.56». «1,200» has no such decimals: thousands.
  // A comma alone means Italian decimals; without one, a dot before exactly three digits is thousands («1.234»).
  const english = /^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(text)
  const plain = english
    ? text.replace(/,/g, '')
    : text.includes(',')
      ? text.replace(/\./g, '').replace(',', '.')
      : /^-?\d{1,3}(\.\d{3})+$/.test(text)
        ? text.replace(/\./g, '')
        : text
  const parsed = Number(plain)
  return plain !== '' && Number.isFinite(parsed) ? parsed : null
}

/** The category of a row that names none. */
const OTHER = 'Altro'

/**
 * Reads the text of a «spese» block of a reply.
 *
 * @param source - the JSON the model wrote: `{"titolo":"…","righe":[{"data":"2026-03-04","voce":"Visita","importo":120.5,"categoria":"Spese mediche"}]}`
 * @returns the cleaned table with totals per category (largest first) and overall, or null when it cannot be drawn
 * @example parseExpenses('{"righe":[{"voce":"Farmaci","importo":"35,20","categoria":"Mediche"}]}')?.totalCents // 3520
 */
export function parseExpenses(source: string): Expenses | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return null
  }
  if (!isObject(parsed) || !Array.isArray(parsed.righe)) return null
  const rows: ExpenseRow[] = []
  let skipped = 0
  for (const item of parsed.righe) {
    if (!isObject(item)) continue
    const what = oneLine(item.voce, EXPENSE_TEXT_MAX)
    const amount = readAmount(item.importo)
    if (!what || amount === null || Math.abs(amount) > EXPENSE_AMOUNT_MAX) {
      skipped += 1
      continue
    }
    rows.push({
      date: oneLine(item.data, 12),
      what,
      category: oneLine(item.categoria, EXPENSE_CATEGORY_MAX) || OTHER,
      // Whole cents: 0.1 + 0.2 must be exactly 0.30.
      cents: Math.round(Number((amount * 100).toPrecision(15)))
    })
    if (rows.length === EXPENSE_ROWS_MAX) break
  }
  if (!rows.length) return null
  const byCategory = new Map<string, number>()
  for (const row of rows) byCategory.set(row.category, (byCategory.get(row.category) ?? 0) + row.cents)
  const totals = [...byCategory].map(([category, cents]) => ({ category, cents }))
  totals.sort((a, b) => b.cents - a.cents)
  return {
    title: oneLine(parsed.titolo, EXPENSE_TEXT_MAX),
    rows,
    totals,
    totalCents: totals.reduce((sum, line) => sum + line.cents, 0),
    skipped
  }
}

/**
 * Cents as an Italian number, comma for the decimals and a dot for thousands: 123450 → «1.234,50».
 *
 * @param cents - the amount in cents
 * @returns the text
 */
export function centsText(cents: number): string {
  const sign = cents < 0 ? '-' : ''
  const whole = Math.floor(Math.abs(cents) / 100)
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${sign}${grouped},${String(Math.abs(cents) % 100).padStart(2, '0')}`
}

/**
 * The table as text to paste in a spreadsheet: a row a line, then the totals.
 *
 * @param table - the expenses
 * @returns date, description, category and amount split by tabs, then each category and the total
 */
export function expensesAsCsv(table: Expenses): string {
  // ! A cell that starts with = + - or @ would run as a formula in a spreadsheet: text read from a document is not trusted.
  const safe = (text: string) => (/^[=+\-@]/.test(text) ? `'${text}` : text)
  const lines = table.rows.map(
    (row) => `${row.date}\t${safe(row.what)}\t${safe(row.category)}\t${centsText(row.cents)}`
  )
  const totals = table.totals.map((line) => `${safe(line.category)}\t${centsText(line.cents)}`)
  return [...lines, '', ...totals, `Totale\t${centsText(table.totalCents)}`].join('\n')
}

/**
 * Cents as the person reading writes them: «1.234,50» in Italian, «1,234.50» in English. Only for the screen: a sheet
 * reads the Italian way (`centsText`).
 *
 * @param cents - the amount in cents
 * @param language - `it` or `en`
 * @returns the text
 */
export const moneyText = (cents: number, language: string): string =>
  language === 'en' ? centsText(cents).replace(/[.,]/g, (sign) => (sign === '.' ? ',' : '.')) : centsText(cents)

/** The same with the sign of the euro, which stays on the same line. @example eurosText(61000, 'it') // '610,00 €' */
export const eurosText = (cents: number, language: string): string => `${moneyText(cents, language)}\u00a0€`
