/**
 * Two readings of the same number, or of the same day, on a photographed paper. Where they do not say the same, the
 * number is shown in amber with what each one read, and the person taps the right one (23/12/2026). Logic only.
 */
import { readAmount } from './expenses'
import { boundedText } from './validate'

/** What two readings said, where they do not agree. Money is in cents, days are `yyyy-MM-dd`. */
export type Doubts = { cents?: number[]; day?: string[] }

/** A value read twice: the best guess, and both when it is not sure. */
type Settled<T> = { value: T | null; doubt?: T[] }

/**
 * Puts two readings together.
 *
 * @param first - what the first one read, or null
 * @param second - what the second one read, or null
 * @param seen - the second value was also found by the first one, somewhere on the paper
 * @returns the value; with `doubt` when they differ, or when only one of them read it
 * @example settle(4710, 4110) // { value: 4710, doubt: [4710, 4110] }
 */
export function settle<T extends string | number>(first: T | null, second: T | null, seen = false): Settled<T> {
  if (first === second) return { value: first }
  if (first === null && seen) return { value: second }
  const doubt = [first, second].filter((value): value is T => value !== null)
  return { value: doubt[0], doubt }
}

/** Every sum of money written in a text, in cents. */
export const amountsIn = (text: string): Set<number> =>
  new Set(
    (text.match(/(?<![\d.,])(?:\d{1,3}(?:[. ]\d{3})+|\d+)[.,] ?\d{2}(?![\d])/g) ?? []).flatMap((written) => {
      const amount = readAmount(written.replace(/ /g, ''))
      return amount === null ? [] : [Math.round(amount * 100)]
    })
  )

/**
 * Checks saved doubts.
 *
 * @param value - what the file held
 * @returns them, or undefined when there is none
 */
export function doubtsFrom(value: unknown): Doubts | undefined {
  const { cents, day } = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const sums = Array.isArray(cents)
    ? cents.filter((one): one is number => Number.isSafeInteger(one) && one >= 0).slice(0, 2)
    : []
  const days = Array.isArray(day)
    ? day
        .map((one) => boundedText(one, 10))
        .filter((one) => /^\d{4}-\d{2}-\d{2}$/.test(one))
        .slice(0, 2)
    : []
  if (!sums.length && !days.length) return undefined
  return { ...(sums.length && { cents: sums }), ...(days.length && { day: days }) }
}
