import { AUTO_COPY_DAYS, AUTO_COPY_KEPT } from './limits'

/** How the weekly copy of the chats is doing. */
export type AutoCopyStatus = {
  /** Time of the newest copy in the folder, or null if there is none (or no folder). */
  last: number | null
  /** Chats found by opening the newest copy again; null when it was not opened. */
  chats: number | null
  /** Why the copy is not safe: the folder is gone or cannot be written, or the newest copy does not open. */
  error: '' | 'missing' | 'write' | 'unreadable'
}

/** One day, in milliseconds. */
const DAY = 24 * 60 * 60 * 1000

/** The name of an automatic copy: `fioca-chat-YYYY-MM-DD.json`. Nothing else in the folder is ever touched. */
const COPY_NAME = /^fioca-chat-(\d{4})-(\d{2})-(\d{2})\.json$/

/** iCloud Drive may swap an old file for a placeholder named `.fioca-chat-….json.icloud`: it is still that copy. */
const ICLOUD_PLACEHOLDER = /^\.(.+)\.icloud$/

/**
 * The name of a copy as it was written, also when iCloud Drive has turned it into a placeholder.
 *
 * @param name - a file name found in the folder
 * @returns the name without the placeholder dress
 */
function storedName(name: string): string {
  return ICLOUD_PLACEHOLDER.exec(name)?.[1] ?? name
}

/**
 * The file name of the copy made on a given day.
 *
 * @param when - the moment of the copy
 * @returns `fioca-chat-YYYY-MM-DD.json`, in local time
 * @example copyFileName(new Date(2026, 11, 9)) // 'fioca-chat-2026-12-09.json'
 */
export function copyFileName(when: Date): string {
  /** Two digits, with a leading zero. */
  const pad = (n: number) => String(n).padStart(2, '0')
  return `fioca-chat-${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}.json`
}

/**
 * The automatic copies among some file names, oldest first.
 *
 * @param names - everything found in the folder
 * @returns only the names that follow the copy pattern, placeholders of iCloud Drive included
 */
export function copyNames(names: string[]): string[] {
  return names
    .filter((name) => COPY_NAME.test(storedName(name)))
    .sort((a, b) => storedName(a).localeCompare(storedName(b)))
}

/**
 * The day of a copy, read from its name.
 *
 * @param name - a name that follows the pattern
 * @returns local midnight of that day, or null if the name does not follow it
 */
export function copyDay(name: string): number | null {
  const match = COPY_NAME.exec(storedName(name))
  if (!match) return null
  const [year, month, dayOfMonth] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(year, month - 1, dayOfMonth)
  // An impossible date such as 2026-99-99 must not count: it would stop the copies for good.
  return date.getMonth() === month - 1 && date.getDate() === dayOfMonth ? date.getTime() : null
}

/**
 * Whether a new copy is due: none yet, or the newest is a week old.
 *
 * @param names - everything found in the folder
 * @param now - the current time
 * @returns true if a copy should be made now
 */
export function isCopyDue(names: string[], now = Date.now()): boolean {
  // ! A copy dated in the future (clock set wrong once) is ignored: it must not hold the next one back.
  const past = copyNames(names)
    .map(copyDay)
    .filter((day): day is number => day !== null && day <= now)
  // The date in the name is when the copy was made, so a week is counted from that day's midnight.
  return past.length === 0 || now - Math.max(...past) >= AUTO_COPY_DAYS * DAY
}

/**
 * The copies to remove so that only the newest ones stay.
 *
 * @param names - everything found in the folder
 * @returns the oldest copies beyond the number kept
 */
export function copiesToRemove(names: string[]): string[] {
  const copies = copyNames(names)
  return copies.slice(0, Math.max(0, copies.length - AUTO_COPY_KEPT))
}
