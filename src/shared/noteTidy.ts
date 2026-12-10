// When to offer a tidy of the base note: once a month, and not the day the note becomes long enough.

import { NOTE_TIDY_DAYS, NOTE_TIDY_MIN_LINES } from './limits'
import { noteLines } from './noteCleanup'

/** One day, in milliseconds. */
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Whether it is time to offer a tidy of the base note.
 * No `askedAt` means it was never offered: due once there are enough lines.
 * A note that has just reached that length is stamped by `noteTidyStarted`, so it waits.
 *
 * @param note - the base note
 * @param askedAt - when it was last offered, in milliseconds, if ever
 * @param now - the current moment, in milliseconds
 * @returns true when the notice should show
 * @example noteTidyDue('a\\nb\\nc', undefined, Date.now()) // true
 */
export function noteTidyDue(note: string, askedAt: number | undefined, now: number): boolean {
  if (noteLines(note).length < NOTE_TIDY_MIN_LINES) return false
  if (askedAt == null || !Number.isFinite(askedAt)) return true
  return now - askedAt >= NOTE_TIDY_DAYS * DAY_MS
}

/**
 * The moment the monthly clock should start: a short note has just become long enough,
 * and nobody has been asked yet.
 *
 * @param previousNote - the note before this save
 * @param nextNote - the note after this save
 * @param askedAt - when it was last offered, if ever
 * @param now - the current moment, in milliseconds
 * @returns the moment to store, or undefined when the clock should stay as it is
 * @example noteTidyStarted('a\\nb', 'a\\nb\\nc', undefined, 1000) // 1000
 */
export function noteTidyStarted(
  previousNote: string,
  nextNote: string,
  askedAt: number | undefined,
  now: number
): number | undefined {
  if (askedAt != null && Number.isFinite(askedAt) && askedAt > 0) return undefined
  const before = noteLines(previousNote).length
  const after = noteLines(nextNote).length
  if (before < NOTE_TIDY_MIN_LINES && after >= NOTE_TIDY_MIN_LINES) return now
  return undefined
}
