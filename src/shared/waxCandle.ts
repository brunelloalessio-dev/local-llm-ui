// How far a drawn candle has burned down: the wax of the day, and where the top of the wax is. Logic only.

/** The hour the candle of the day starts to burn: before it, the day is still whole. */
const FIRST_HOUR = 6

/** Where the wax stands in the drawing of `WaxCandle`, and how tall it may be, in its units. */
const FOOT = 102
const TALL = 60
const STUB = 8

/** The height of the whole drawing of `WaxCandle`, in its units. */
export const WAX_DRAWING = 110

/**
 * How much of the day is left, for the candle of the new chat: whole until 6 in the morning, then less and less
 * until midnight.
 *
 * @param when - the moment, in the time zone of the computer
 * @returns from 1 (whole) down to 0 (midnight is about to strike)
 * @example dayLeft(new Date(2026, 11, 24, 15)) // 0.5
 */
export function dayLeft(when: Date): number {
  const hour = when.getHours() + when.getMinutes() / 60
  return hour < FIRST_HOUR ? 1 : (24 - hour) / (24 - FIRST_HOUR)
}

/**
 * How tall the wax is.
 *
 * @param left - how much is left, from 1 to 0; anything outside is brought back inside
 * @returns the height in the units of the drawing: at zero a stub remains
 */
export const waxHeight = (left: number): number => STUB + (TALL - STUB) * Math.min(1, Math.max(0, left))

/**
 * Where the top of the wax is, which is where the wick starts.
 *
 * @param left - how much is left, from 1 to 0
 * @returns the distance from the top of the drawing, in its units
 */
export const waxTop = (left: number): number => FOOT - waxHeight(left)
