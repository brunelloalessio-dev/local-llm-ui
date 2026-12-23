/**
 * «Quanto spenderò»: what the next twelve months of a supply should cost (23/12/2026). The use of the same seasons, from
 * the bills of the last year, at the price of the last one. The program works it out, without a model.
 * ! With part of a year there is no estimate: winter is not summer. It says how many months are missing.
 */
import type { Bill } from './bills'

/**
 * The estimate, with the bills it comes from; or how many months of bills are missing; or two supplies mixed; or the day
 * of the last bill, when it is too old to say anything of the year to come.
 */
export type YearAhead =
  | { cents: number; documents: string[]; from: string; to: string }
  | { missing: number }
  | { mixed: true }
  | { old: string }

const DAY = 86_400_000
const YEAR = 365
/** Days that may be missing here and there: a bill often starts some days after the one before. */
const HOLES = 20
/** Days a bill may share with the others of its supply. More than these, they are of two houses. */
const SHARED = 5
/** How old the last bill may be, in days. */
const OLD = 270

/** A day as a count of days, to add and subtract. */
const dayNumber = (key: string): number => Math.round(Date.parse(key) / DAY)
/** The day of such a count, as `yyyy-MM-dd`. */
const dayKey = (day: number): string => new Date(day * DAY).toISOString().slice(0, 10)

/**
 * The next twelve months of one supply.
 *
 * @param bills - the bills of one kind, in any order
 * @param now - today
 * @returns the estimate or why there is none; null without a complete bill
 * @example yearAhead(aYearOfBills, new Date()) // { cents: 78000, documents: ['luce-gen.pdf', …], from: '2026-01-01', to: '2026-12-31' }
 */
export function yearAhead(bills: Bill[], now: Date): YearAhead | null {
  const whole = bills
    .flatMap(({ document, period, use, total, fixed, settled }) => {
      if (!period || !use || !total || use.amount <= 0) return []
      const [from, to] = [dayNumber(period.from), dayNumber(period.to)]
      if (to < from) return []
      return [{ document, from, to, use: use.amount, cents: total.cents, fixed: fixed?.cents, settled }]
    })
    .sort((a, b) => a.to - b.to)
  // ! A settlement tells what was used, not what it costs: its total holds other months.
  const last = whole.filter(({ settled }) => !settled).at(-1)
  if (!last) return null
  const end = whole.at(-1)!.to
  const start = end - YEAR + 1
  const covered = new Set<number>()
  const documents: string[] = []
  let used = 0
  // A settlement only fills the holes: it goes over months that were billed already.
  const recent = whole.filter(({ to }) => to >= start).reverse()
  for (const bill of [...recent.filter(({ settled }) => !settled), ...recent.filter(({ settled }) => settled)]) {
    let [fresh, shared] = [0, 0]
    for (let day = Math.max(bill.from, start); day <= bill.to; day += 1) {
      if (covered.has(day)) shared += 1
      else {
        covered.add(day)
        fresh += 1
      }
    }
    if (shared > SHARED && !bill.settled) return { mixed: true }
    if (!fresh) continue
    used += (bill.use / (bill.to - bill.from + 1)) * fresh
    documents.push(bill.document)
  }
  if (covered.size < YEAR - HOLES) return { missing: Math.max(1, Math.round((YEAR - covered.size) / 30.4)) }
  if (Math.floor(now.getTime() / DAY) - end > OLD) return { old: dayKey(end) }
  const fixedOfDay = last.fixed === undefined ? 0 : last.fixed / (last.to - last.from + 1)
  const price = (last.cents - (last.fixed ?? 0)) / last.use
  const cents = (used / covered.size) * YEAR * price + fixedOfDay * YEAR
  return {
    cents: Math.round(cents),
    documents: documents.reverse(),
    from: dayKey(Math.min(...covered)),
    to: dayKey(end)
  }
}

/** The sum as it is said: nobody knows a year to the euro. @example roundEuros(78412) // 780 */
export const roundEuros = (cents: number): number => Math.round(cents / 1000) * 10
