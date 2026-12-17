/**
 * The repeat rule of a calendar event (`RRULE`) and the days it lands on. Pure logic, no Electron.
 * Understood: FREQ, INTERVAL, COUNT, UNTIL, BYDAY (also «first Monday», `1MO`, and «last Friday», `-1FR`),
 * BYMONTHDAY, BYMONTH, BYSETPOS, and in a yearly repeat BYYEARDAY, BYWEEKNO (ISO weeks) and weekdays of
 * the whole year (`20MO`). A rule with any other part, with a part it cannot read, or with a part where
 * it means nothing, stays a single event: better once on the right day than often on wrong ones.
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
  /** Which of the days a month (a week, a year) picks: 1 the first, -1 the last. */
  bysetpos: number[] | null
  /** Days of the year, 1 to 366; negative ones count from the end. Yearly repeats only. */
  byyearday: number[] | null
  /** ISO weeks of the year, 1 to 53; negative ones count from the end. Yearly repeats only. */
  byweekno: number[] | null
  /** The day a week starts on, 0 (Sunday) to 6; Monday unless `WKST` says otherwise. Weekly repeats only. */
  weekStart: number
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
    // Up to 53: a yearly repeat counts the weekdays of the whole year («the 20th Monday»).
    if (nth !== null && (nth === 0 || Math.abs(nth) > 53)) continue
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
  if (['BYHOUR', 'BYMINUTE', 'BYSECOND'].some((key) => key in parts)) return null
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
    bysetpos: numbers(parts.BYSETPOS, 366),
    byyearday: numbers(parts.BYYEARDAY, 366),
    byweekno: numbers(parts.BYWEEKNO, 53),
    weekStart: WEEKDAY[(parts.WKST ?? '').toUpperCase()] ?? 1
  }
  // A part that was there but could not be read would make the event appear on wrong days.
  const unread = [
    [parts.BYDAY, rule.byday],
    [parts.BYMONTHDAY, rule.bymonthday],
    [parts.BYMONTH, rule.bymonth],
    [parts.BYSETPOS, rule.bysetpos],
    [parts.BYYEARDAY, rule.byyearday],
    [parts.BYWEEKNO, rule.byweekno],
    [parts.WKST, parts.WKST?.toUpperCase() in WEEKDAY]
  ].some(([written, read]) => written && !read)
  return unread || !makesSense(rule, parts.WKST) ? null : rule
}

/**
 * Whether the parts of a rule go together, as the standard allows: days of the month only filter a daily
 * repeat, positions need a set of days, days and weeks of the year belong to a yearly repeat.
 *
 * @param rule - the repeat as read
 * @param weekStart - the `WKST` part, if any: it moves the weeks of a weekly repeat, but ISO weeks start on Monday
 * @returns true when the rule can be placed
 */
function makesSense(rule: Repeat, weekStart: string | undefined): boolean {
  const { freq } = rule
  if ((rule.byyearday || rule.byweekno) && freq !== 'YEARLY') return false
  if (freq === 'WEEKLY' && rule.bymonthday) return false
  if (freq === 'DAILY' && rule.bysetpos) return false
  if (freq === 'WEEKLY' && rule.bysetpos && !rule.byday) return false
  // An nth weekday means nothing inside one week, or inside an ISO week.
  const nth = rule.byday?.some((item) => item.nth !== null)
  if (nth && (freq === 'DAILY' || freq === 'WEEKLY' || rule.byweekno)) return false
  // Inside a month there are at most five of each weekday.
  const inMonths = freq === 'MONTHLY' || (freq === 'YEARLY' && rule.bymonth)
  if (inMonths && rule.byday?.some((item) => item.nth !== null && Math.abs(item.nth) > 5)) return false
  return !(rule.byweekno && weekStart && weekStart.toUpperCase() !== 'MO')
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
 * The ISO week of a day (weeks start on Monday; week 1 holds the first Thursday), and how many weeks its year has.
 *
 * @param date - the day
 * @returns the week number and the weeks of that ISO year
 */
function isoWeek(date: Date): { week: number; weeks: number } {
  const thursday = new Date(date.getTime() + (3 - ((date.getUTCDay() + 6) % 7)) * DAY_MS)
  const year = thursday.getUTCFullYear()
  const week = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / DAY_MS / 7) + 1
  // A year has 53 weeks when 28 December, always in its last week, is in week 53.
  const last = new Date(Date.UTC(year, 11, 28))
  const lastThursday = new Date(last.getTime() + (3 - ((last.getUTCDay() + 6) % 7)) * DAY_MS)
  const weeks = Math.floor((lastThursday.getTime() - Date.UTC(year, 0, 1)) / DAY_MS / 7) + 1
  return { week, weeks }
}

/**
 * Whether a day of a year is one the rule's yearly parts pick, before `BYSETPOS`: days of the year,
 * ISO weeks, and weekdays counted in the whole year («the 20th Monday»).
 *
 * @param rule - the repeat
 * @param date - the day
 * @param first - the first day of the repeat
 * @returns true when the day is picked
 */
function pickedInYear(rule: Repeat, date: Date, first: Date): boolean {
  const year = date.getUTCFullYear()
  const length = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365
  const doy = Math.round((date.getTime() - Date.UTC(year, 0, 1)) / DAY_MS) + 1
  if (rule.byyearday && !rule.byyearday.some((n) => (n > 0 ? n : length + n + 1) === doy)) return false
  if (rule.byweekno) {
    const { week, weeks } = isoWeek(date)
    if (!rule.byweekno.some((n) => (n > 0 ? n : weeks + n + 1) === week)) return false
    // Weeks with no day named keep the weekday the repeat started on.
    if (!rule.byday && date.getUTCDay() !== first.getUTCDay()) return false
  }
  if (rule.bymonthday) {
    const monthLength = new Date(Date.UTC(year, date.getUTCMonth() + 1, 0)).getUTCDate()
    const dom = date.getUTCDate()
    if (!rule.bymonthday.some((n) => (n > 0 ? n : monthLength + n + 1) === dom)) return false
  }
  if (!rule.byday) return true
  const fromStart = Math.ceil(doy / 7)
  const fromEnd = -Math.ceil((length - doy + 1) / 7)
  return rule.byday.some(
    (item) => item.weekday === date.getUTCDay() && (item.nth === null || item.nth === fromStart || item.nth === fromEnd)
  )
}

/**
 * Whether a day of a yearly repeat is in its year's selection, `BYSETPOS` included.
 *
 * @param rule - the repeat
 * @param day - the day being asked
 * @param start - the first day of the repeat
 * @returns true when the day is one of the year's
 */
function inYear(rule: Repeat, day: number, start: number): boolean {
  const date = dateOf(day)
  const first = dateOf(start)
  if (!pickedInYear(rule, date, first)) return false
  if (!rule.bysetpos) return true
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1) / DAY_MS
  const yearEnd = Date.UTC(date.getUTCFullYear() + 1, 0, 1) / DAY_MS
  const chosen: number[] = []
  for (let other = yearStart; other < yearEnd; other += 1) {
    if (
      (!rule.bymonth || rule.bymonth.includes(dateOf(other).getUTCMonth() + 1)) &&
      pickedInYear(rule, dateOf(other), first)
    )
      chosen.push(other)
  }
  const at = chosen.indexOf(day)
  return rule.bysetpos.some((pos) => (pos > 0 ? pos - 1 : chosen.length + pos) === at)
}

/**
 * Whether a day of a weekly repeat is picked, `BYSETPOS` choosing among the week's days («the last working day»).
 *
 * @param rule - the repeat
 * @param day - the day being asked
 * @param weekdays - the weekdays the repeat names
 * @returns true when the day is one of the week's
 */
function inWeek(rule: Repeat, day: number, weekdays: number[]): boolean {
  if (!weekdays.includes(dateOf(day).getUTCDay())) return false
  if (!rule.bysetpos) return true
  // First day of the same week, then the named days in order.
  const first = day - ((dateOf(day).getUTCDay() - rule.weekStart + 7) % 7)
  const chosen = [0, 1, 2, 3, 4, 5, 6]
    .map((n) => first + n)
    .filter((other) => weekdays.includes(dateOf(other).getUTCDay()))
  const at = chosen.indexOf(day)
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
    if (rule.bymonthday && !inMonth({ ...rule, byday: null }, day, start)) return false
    return (day - start) % rule.interval === 0
  }
  if (rule.freq === 'WEEKLY') {
    // Weeks start on Monday, as a calendar does when it does not say otherwise (`WKST` changes that).
    // Day 0 was a Thursday, so a week starting on `weekStart` begins `(4 - weekStart + 7) % 7` days before it.
    const shift = (4 - rule.weekStart + 7) % 7
    const weeks = Math.floor((day + shift) / 7) - Math.floor((start + shift) / 7)
    if (weeks < 0 || weeks % rule.interval !== 0) return false
    return inWeek(rule, day, rule.byday?.map((item) => item.weekday) ?? [from.getUTCDay()])
  }
  if (rule.freq === 'MONTHLY') {
    const months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth()
    return months >= 0 && months % rule.interval === 0 && inMonth(rule, day, start)
  }
  const years = to.getUTCFullYear() - from.getUTCFullYear()
  if (years < 0 || years % rule.interval !== 0) return false
  // Days and weeks of the year, or weekdays with no month: counted in the whole year.
  if (rule.byyearday || rule.byweekno || (rule.byday && !rule.bymonth)) return inYear(rule, day, start)
  // Otherwise in the start's month unless the rule names months or days of the month (those run every month).
  if (!rule.bymonth && !rule.bymonthday && to.getUTCMonth() !== from.getUTCMonth()) return false
  return inMonth(rule, day, start)
}

/**
 * How many times are left of a counted repeat that a change «from this one on» splits: the times
 * before the change are already spent. Exceptions count too, as the standard says.
 *
 * @param rule - the repeat of the original event
 * @param start - its first day
 * @param split - the day the change starts from
 * @param most - the most days looked at
 * @returns the times left, at least 1; null when the repeat has no count
 */
export function countLeft(rule: Repeat, start: number, split: number, most: number): number | null {
  if (rule.count === null) return null
  let spent = 0
  for (let day = start; day < split && day <= start + most && spent < rule.count; day += 1) {
    if (matches(rule, start, day)) spent += 1
  }
  return Math.max(1, rule.count - spent)
}
