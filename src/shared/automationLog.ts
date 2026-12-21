import { AUTOMATION_LOG_MAX } from './limits'
import { oneLine, trimmedText } from './validate'

/** One attempt of an automation, kept by the computer so the history does not depend on the chats. */
export type RunRecord = {
  /** When the attempt started, in milliseconds. */
  at: number
  /** How long it took, in milliseconds. */
  durationMs: number
  /** The attempt ended with an error, or never produced an answer. */
  failed: boolean
  /** The chat it wrote, if one was kept. It may have been deleted since. */
  chatId?: string
  /** The first words of the answer. */
  preview: string
  /**
   * It never started at its time, `at`: the computer was off, or on but not ready in time (the model off, a low
   * battery, other answers).
   */
  missed?: 'off' | 'busy'
}

/** How many characters of the answer a record keeps. */
export const RUN_PREVIEW_MAX = 110

/**
 * Cleans a stored log.
 *
 * @param value - anything
 * @returns the valid records, oldest first, at most `AUTOMATION_LOG_MAX`
 */
export function readRunLog(value: unknown): RunRecord[] {
  const records: RunRecord[] = []
  for (const item of Array.isArray(value) ? value : []) {
    if (!item || typeof item !== 'object') continue
    const row = item as Partial<Record<keyof RunRecord, unknown>>
    if (!Number.isFinite(row.at) || !Number.isFinite(row.durationMs)) continue
    const chatId = trimmedText(row.chatId, 80)
    records.push({
      at: row.at as number,
      durationMs: Math.max(0, row.durationMs as number),
      failed: row.failed === true,
      ...(chatId ? { chatId } : {}),
      preview: oneLine(row.preview, RUN_PREVIEW_MAX),
      ...(row.missed === 'off' || row.missed === 'busy' ? { missed: row.missed } : {})
    })
  }
  return records.slice(-AUTOMATION_LOG_MAX)
}

/**
 * Adds a record to a log, keeping the newest `AUTOMATION_LOG_MAX`.
 *
 * @param log - the log so far
 * @param record - the attempt that just ended
 * @returns the new log
 */
export function withRun(log: RunRecord[] | undefined, record: RunRecord): RunRecord[] {
  return [...(log ?? []), record].slice(-AUTOMATION_LOG_MAX)
}
