// A day as `yyyy-MM-dd`: how days are saved, compared and sent. Logic only.

/**
 * A number with at least two digits.
 *
 * @param value - a day, a month, an hour
 * @returns it with a leading zero when needed
 * @example twoDigits(7) // '07'
 */
export const twoDigits = (value: number): string => String(value).padStart(2, '0')

/**
 * The key of a day given in pieces. It is not checked: 30 February stays 30 February.
 *
 * @param year - the full year
 * @param month - as in `Date.getMonth()`: 0 is January
 * @param day - the day of the month
 * @returns `yyyy-MM-dd`
 * @example dayKeyOf(2026, 11, 8) // '2026-12-08'
 */
export const dayKeyOf = (year: number, month: number, day: number): string =>
  `${year}-${twoDigits(month + 1)}-${twoDigits(day)}`

/**
 * The day of a moment, in the computer's time zone.
 *
 * @param when - the moment; now when missing
 * @returns `yyyy-MM-dd`
 * @example localDay(new Date(2026, 11, 8)) // '2026-12-08'
 */
export const localDay = (when = new Date()): string => dayKeyOf(when.getFullYear(), when.getMonth(), when.getDate())
