// Whether the disk of the chats is nearly full, and whether it is time to say so. Logic only.
import { DISK_LOW_BYTES, DISK_NOTICE_EVERY_MS } from './limits'

/** What the Settings row and the notification read. `free` is null when the disk cannot be asked. */
export type DiskSpace = { free: number | null; low: boolean }

/**
 * The smaller free space of the folders asked, so the tighter disk decides.
 *
 * @param spaces Free bytes of each folder; null where it could not be read.
 * @returns the smallest known value, or null when none is known
 * @example leastSpace([8e9, null, 2e9]) // 2e9
 */
export function leastSpace(spaces: (number | null)[]): number | null {
  const known = spaces.filter((space): space is number => space !== null && Number.isFinite(space) && space >= 0)
  return known.length ? Math.min(...known) : null
}

/**
 * Whether the free space is under the warning threshold.
 *
 * @param free Free bytes, or null when unknown (never counted as low).
 * @param threshold The limit; `DISK_LOW_BYTES` by default.
 * @returns true when it is low
 */
export function isDiskLow(free: number | null, threshold: number = DISK_LOW_BYTES): boolean {
  return free !== null && free < threshold
}

/**
 * Whether a notification may go out now: at most one for each day.
 *
 * @param lastAt When the last one went, in milliseconds; 0 for never.
 * @param now The current moment.
 * @returns true when a day has passed
 */
export function mayNotify(lastAt: number, now: number): boolean {
  return now - lastAt >= DISK_NOTICE_EVERY_MS
}
