/** The edition of the news this device had seen before the current run started; null if none. */
let before: string | null = null

/**
 * Remembers which edition was seen before this run recorded the current one.
 *
 * @param seen the value kept on the device
 */
export function rememberNewsSeen(seen: string | null): void {
  before = seen
}

/**
 * @returns the edition seen before this run, for the news screen to say what changed since
 */
export function newsSeenBefore(): string | null {
  return before
}
