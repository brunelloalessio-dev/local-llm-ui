/** Where each sentence of a recording starts in its sound, to hear that point again. Logic only. */
import { SPOKEN_TIMES_MAX } from './limits'

/** Pairs of a place in the text and a second of the sound, both growing. */
export type SpokenTimes = [at: number, second: number][]

/**
 * Checks the times of a transcription, from the recognition or from disk.
 *
 * @param value - not trusted
 * @param length - how long the text is
 * @returns the times, or undefined when there are none or one is out of place: a wrong point is worse than none
 */
export function readTimes(value: unknown, length: number): SpokenTimes | undefined {
  if (!Array.isArray(value) || !value.length || value.length > SPOKEN_TIMES_MAX) return undefined
  const out: SpokenTimes = []
  for (const item of value) {
    if (!Array.isArray(item)) return undefined
    const [at, second] = item as unknown[]
    const [lastAt, lastSecond] = out.at(-1) ?? [-1, 0]
    if (!Number.isInteger(at) || typeof second !== 'number' || !Number.isFinite(second)) return undefined
    if ((at as number) <= lastAt || (at as number) >= length || second < lastSecond) return undefined
    out.push([at as number, second])
  }
  return out
}

/** A piece of the text with the second it starts at; null for what comes before the first mark. */
export type SpokenPiece = { text: string; second: number | null }

/**
 * Cuts a text at its marks.
 *
 * @param text - the transcription
 * @param times - its marks
 * @returns the pieces, which joined give the text back
 * @example spokenPieces('Ciao. Bene.', [[0, 0], [6, 2.5]]) // [{ text: 'Ciao. ', second: 0 }, { text: 'Bene.', second: 2.5 }]
 */
export function spokenPieces(text: string, times: SpokenTimes): SpokenPiece[] {
  const pieces = times.map(([at, second], index) => ({ text: text.slice(at, times[index + 1]?.[0]), second }))
  return times[0]?.[0] ? [{ text: text.slice(0, times[0][0]), second: null }, ...pieces] : pieces
}

/** A second of a recording as a clock. @example clock(754) // '12:34' */
export const clock = (second: number): string =>
  `${Math.floor(second / 60)}:${String(Math.floor(second % 60)).padStart(2, '0')}`
