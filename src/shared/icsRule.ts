/**
 * The repeat rule of a calendar event (`RRULE`) and the days it lands on. Pure logic, no Electron.
 * Understood: FREQ, INTERVAL, COUNT, UNTIL, BYDAY (also «first Monday», `1MO`, and «last Friday», `-1FR`),
 * BYMONTHDAY, BYMONTH and BYSETPOS (the last two only where they make sense). A rule with any other part,
 * or with a part it cannot read, stays a single event: better once on the right day than often on wrong ones.
 */

const DAY_MS = 86_400_000
const WEEKDAY: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 }

/** One day of the week in a rule, with its place in the month when it has one (`2TU`, `-1FR`). */
type RuleDay = { weekday: number; nth: number | null }

/** A repeat, from `RRULE`. Days are counted from 1 January 1970. */
export type Repeat = {
  freq: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
  interval: number
  count: number | null
  until: number | null
  byday: RuleDay[] | null
  /** Days of the month; negative ones count from the end (-1 is the last). */
  bymonthday: number[] | null
  /** Months, 1 to 12. */
  bymonth: number[] | null
  /** Which of the days a month picks: 1 the first, -1 the last. */
  bysetpos: number[] | null
}

/**
 * A list of whole numbers, such as `1,15,-1`, keeping only those in range and never 0.
 *
 * @param value - the value of the rule part, or undefined
 * @param max - the largest size allowed, either sign
 * @returns the numbers, or null when there are none
 */
function numbers(value: string | undefined, max: number): number[] | null {
  if (!value) return null
  const list = value
    .split(',')
    .map((token) => Number(token.trim()))
    .filter((n) => Number.isInteger(n) && n !== 0 && Math.abs(n) <= max)
  return list.length ? list : null
}

/**
 * The days a rule names, such as `MO,TH` or `1MO,-1FR`.
 *
 * @param value - the BYDAY value
 * @returns the days, or null when none could be read
 */
function byday(value: string): RuleDay[] | null {
  const days: RuleDay[] = []
  for (const token of value.split(',')) {
    const match = /^([+-]?\d{1,2})?([A-Z]{2})$/.exec(token.trim().toUpperCase())
    const weekday = match ? WEEKDAY[match[2]] : undefined
    if (!match || weekday === undefined) continue
    const nth = match[1] ? Number(match[1]) : null
    if (nth !== null && (nth === 0 || Math.abs(nth) > 5)) continue
    days.push({ weekday, nth })
  }
  return days.length ? days : null
}

/**
 * The repeat, from `RRULE`. Anything this does not understand is left as a single event.
 *
 * @param value - the rule
 * @param readDay - turns the `UNTIL` value into a day number
 * @returns the repeat, or null
 * @example parseRule('FREQ=MONTHLY;BYDAY=-1FR', () => null) // the last Friday of every month
 */
export function parseRule(value: string, readDay: (until: string) => number | null): Repeat | null {
  const parts: Record<string, string> = Object.fromEntries(
    value.split(';').map((part) => {
      const [key, ...rest] = part.split('=')
      return [key.trim().toUpperCase(), rest.join('=').trim()]
    })
  )
  const freq = parts.FREQ
  // Parts that change which days are picked and are not understood here.
  if (['BYYEARDAY', 'BYWEEKNO', 'BYHOUR', 'BYMINUTE', 'BYSECOND'].some((key) => key in parts)) return null
  if (freq !== 'DAILY' && freq !== 'WEEKLY' && freq !== 'MONTHLY' && freq !== 'YEARLY') return null
  const interval = Math.max(1, Math.round(Number(parts.INTERVAL)) || 1)
  const count = Number(parts.COUNT)
  const rule: Repeat = {
    freq,
    interval,
    count: Number.isFinite(count) && count > 0 ? count : null,
    until: parts.UNTIL ? readDay(parts.UNTIL) : null,
    byday: parts.BYDAY ? byday(parts.BYDAY) : null,
    bymonthday: numbers(parts.BYMONTHDAY, 31),
    bymonth: numbers(parts.BYMONTH, 12)?.filter((month) => month > 0) ?? null,
    bysetpos: numbers(parts.BYSETPOS, 366)
  }
  // A part that was there but could not be read would make the event appear on wrong days.
  const unread = [
    [parts.BYDAY, rule.byday],
    [parts.BYMONTHDAY, rule.bymonthday],
    [parts.BYMONTH, rule.bymonth],
    [parts.BYSETPOS, rule.bysetpos]
  ].some(([written, read]) => written && !read)
  if (unread) return null
  const daily = freq === 'DAILY' || freq === 'WEEKLY'
  // Days of the month or positions in a daily or weekly repeat, or weekdays of a whole year: not placed here.
  if (daily && (rule.bymonthday || rule.bysetpos)) return null
  if (freq === 'YEARLY' && rule.byday && !rule.bymonth) return null
  return rule
}

/**
 * The date of a day number, in UTC (day numbers carry no time).
 *
 * @param day - days from 1 January 1970
 * @returns the date
 */
const dateOf = (day: number): Date => new Date(day * DAY_MS)

/**
 * Whether a day of a month is one the rule's day parts pick, before `BYSETPOS`.
 *
 * @param rule - the repeat
 * @param date - the day
 * @param length - how many days the month has
 * @param first - the first day of the repeat, for when the rule names no day
 * @returns true when the day is picked
 */
function picked(rule: Repeat, date: Date, length: number, first: Date): boolean {
  const dom = date.getUTCDate()
  if (rule.bymonthday && !rule.bymonthday.some((n) => (n > 0 ? n : length + n + 1) === dom)) return false
  if (rule.byday) {
    const fromStart = Math.ceil(dom / 7)
    const fromEnd = -Math.ceil((length - dom + 1) / 7)
    const fits = rule.byday.some(
      (item) =>
        item.weekday === date.getUTCDay() && (item.nth === null || item.nth === fromStart || item.nth === fromEnd)
    )
    if (!fits) return false
  }
  // With no day named, the repeat keeps the day of the month it started on.
  return Boolean(rule.bymonthday || rule.byday) || dom === first.getUTCDate()
}

/**
 * Whether a day of a monthly or yearly repeat is in its month's selection, `BYSETPOS` included.
 *
 * @param rule - the repeat
 * @param day - the day being asked
 * @param start - the first day of the repeat
 * @returns true when the day is one of the month's
 */
function inMonth(rule: Repeat, day: number, start: number): boolean {
  const date = dateOf(day)
  const first = dateOf(start)
  const length = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
  if (!picked(rule, date, length, first)) return false
  if (!rule.bysetpos) return true
  const chosen: number[] = []
  for (let dom = 1; dom <= length; dom += 1) {
    const other = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), dom))
    if (picked(rule, other, length, first)) chosen.push(dom)
  }
  const at = chosen.indexOf(date.getUTCDate())
  return rule.bysetpos.some((pos) => (pos > 0 ? pos - 1 : chosen.length + pos) === at)
}

/**
 * Whether a day is one of the repeats. The count and the exceptions are applied by the caller.
 *
 * @param rule - the repeat
 * @param start - the first day
 * @param day - the day being asked
 * @returns true when the rule lands on that day
 */
export function matches(rule: Repeat, start: number, day: number): boolean {
  if (day < start || (rule.until !== null && day > rule.until)) return false
  const from = dateOf(start)
  const to = dateOf(day)
  if (rule.bymonth && !rule.bymonth.includes(to.getUTCMonth() + 1)) return false
  if (rule.freq === 'DAILY') {
    if (rule.byday && !rule.byday.some((item) => item.weekday === to.getUTCDay())) return false
    return (day - start) % rule.interval === 0
  }
  if (rule.freq === 'WEEKLY') {
    // Weeks start on Monday, as a calendar does when it does not say otherwise.
    const weeks = Math.floor((day + 3) / 7) - Math.floor((start + 3) / 7)
    if (weeks < 0 || weeks % rule.interval !== 0) return false
    const days = rule.byday?.map((item) => item.weekday) ?? [from.getUTCDay()]
    return days.includes(to.getUTCDay())
  }
  if (rule.freq === 'MONTHLY') {
    const months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth()
    return months >= 0 && months % rule.interval === 0 && inMonth(rule, day, start)
  }
  // Yearly: in the start's month unless the rule names months.
  if (!rule.bymonth && to.getUTCMonth() !== from.getUTCMonth()) return false
  const years = to.getUTCFullYear() - from.getUTCFullYear()
  return years >= 0 && years % rule.interval === 0 && inMonth(rule, day, start)
}
