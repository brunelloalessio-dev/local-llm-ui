/**
 * The checks on text and objects that come from outside (the network, a backup, the disk, the model).
 * Anything of the wrong shape becomes an empty value; nothing here throws.
 * Other files use these instead of writing `typeof x === 'string'` by hand.
 */

/** True for anything whose fields can be read. */
export const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object'

/**
 * The received text, or empty if it is not text or too long.
 *
 * @param value Anything.
 * @param max Longest accepted; longer is refused, not cut.
 */
export function boundedText(value: unknown, max = 200): string {
  return typeof value === 'string' && value.length <= max ? value : ''
}

/**
 * A string cut to `max`, as it is.
 *
 * @param value Anything.
 * @param max Longest kept; the rest is cut.
 * @returns The text, or '' if it is not text.
 */
export function cutText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

/** Like `cutText`, with spaces at the ends removed first. */
export function trimmedText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/** Like `trimmedText`, with every run of spaces and line breaks turned into one space. */
export function oneLine(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/**
 * Whether a value is a text, empty included.
 *
 * @param value - not trusted
 * @returns true for a string
 */
export const isText = (value: unknown): value is string => typeof value === 'string'

/**
 * A day written `yyyy-MM-dd` that is in the calendar.
 *
 * @param value - not trusted
 * @returns it, or an empty text
 */
export function realDay(value: unknown): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(boundedText(value, 10))
  if (!parts) return ''
  const [year, month, day] = parts.slice(1).map(Number)
  const date = new Date(year, month - 1, day)
  return year >= 1990 && date.getMonth() === month - 1 && date.getDate() === day ? parts[0] : ''
}
