import { cleanErrorText, type ErrorEntry, type ErrorSource } from '../shared/errorLog'
import { ERROR_LOG_MAX } from '../shared/limits'

/** The latest errors, newest first. Kept in memory: it starts empty at each launch. */
const entries: ErrorEntry[] = []

/**
 * Remembers one error. The text is cleaned here, so nothing personal is ever stored.
 *
 * @param source Which part failed.
 * @param raw The error text, as it came.
 */
export function recordError(source: ErrorSource, raw: string): void {
  const testo = cleanErrorText(raw)
  if (!testo) return
  entries.unshift({ quando: new Date().toISOString(), fonte: source, testo })
  if (entries.length > ERROR_LOG_MAX) entries.length = ERROR_LOG_MAX
}

/**
 * The errors kept so far.
 *
 * @returns a copy, newest first
 */
export function recentErrors(): ErrorEntry[] {
  return entries.map((entry) => ({ ...entry }))
}
