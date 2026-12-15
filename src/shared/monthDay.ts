/** Automations that run once a month: on a numbered day, on the last day, or on a working day. */

/**
 * On which day of the month an automation runs. A number is that day: in a shorter month it is the
 * last day instead, so «the 31st» never skips a month. `firstWorkday` and `lastWorkday` skip Saturday
 * and Sunday (bank holidays are not known).
 * ! Stored on disk and sent over the network.
 */
export type MonthDay = number | 'last' | 'firstWorkday' | 'lastWorkday'

/** The named days, in the order they are offered. */
export const NAMED_MONTH_DAYS = ['last', 'firstWorkday', 'lastWorkday'] as const

/**
 * Whether a value is a valid day of the month.
 *
 * @param value Anything, from disk or from the network.
 * @returns True for a whole number from 1 to 31 or one of the named days.
 * @example isMonthDay(31) // true
 * @example isMonthDay(0) // false
 */
export function isMonthDay(value: unknown): value is MonthDay {
  if (typeof value === 'number') return Number.isInteger(value) && value >= 1 && value <= 31
  return NAMED_MONTH_DAYS.some((name) => name === value)
}

/**
 * How many days a month has.
 *
 * @param year Full year.
 * @param month Month as in Date.getMonth(): 0 is January.
 * @returns 28 to 31; leap years included.
 * @example daysInMonth(2028, 1) // 29
 */
export function daysInMonth(year: number, month: number): number {
  // Day 0 of the next month is the last day of this one.
  return new Date(year, month + 1, 0).getDate()
}

/**
 * Whether a day of a month falls from Monday to Friday.
 *
 * @param year Full year.
 * @param month Month as in Date.getMonth().
 * @param day Day of the month.
 * @returns True on a working day.
 */
function isWorkday(year: number, month: number, day: number): boolean {
  const weekday = new Date(year, month, day).getDay()
  return weekday !== 0 && weekday !== 6
}

/**
 * The day of a given month on which the automation runs.
 *
 * @param monthDay The choice of the automation.
 * @param year Full year.
 * @param month Month as in Date.getMonth().
 * @returns The day of the month, from 1 to 31.
 * @example dayInMonth(31, 2027, 1) // 28
 * @example dayInMonth('firstWorkday', 2026, 7) // 3: 1 August 2026 is a Saturday
 */
export function dayInMonth(monthDay: MonthDay, year: number, month: number): number {
  const last = daysInMonth(year, month)
  if (typeof monthDay === 'number') return Math.min(monthDay, last)
  if (monthDay === 'last') return last
  if (monthDay === 'firstWorkday') {
    let day = 1
    while (!isWorkday(year, month, day)) day += 1
    return day
  }
  let day = last
  while (!isWorkday(year, month, day)) day -= 1
  return day
}

/**
 * Whether an automation runs on a calendar day.
 *
 * @param date Any moment of that day, in local time.
 * @param weekdays The days of the week of a weekly automation, as in Date.getDay().
 * @param monthDay The day of a monthly one: when set, the weekdays do not count.
 * @returns True if that day is one of its days.
 */
export function runsOn(date: Date, weekdays: number[], monthDay?: MonthDay): boolean {
  if (monthDay === undefined) return weekdays.includes(date.getDay())
  return date.getDate() === dayInMonth(monthDay, date.getFullYear(), date.getMonth())
}
