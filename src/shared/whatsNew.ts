// The screen that says what is new after an update. Its lines are in `lingue/*/news.ts`.

/**
 * The release whose news the lines tell. Change it together with the lines, only when a release has
 * something worth showing: whoever already saw this edition is not shown it again.
 */
export const NEWS_EDITION = '1.46.0'

/** Where each device keeps the last edition it saw. */
export const NEWS_KEY = 'lume-novita'

/**
 * Whether the news opens by itself. Someone with no chats yet has just installed: nothing is new.
 *
 * @param seen edition this device saw last, null if none
 * @param used true if there is a chat with messages
 * @returns true if the screen has to open
 * @example showsNews(null, true) // true: first update that brings the screen
 */
export function showsNews(seen: string | null, used: boolean): boolean {
  return used && seen !== NEWS_EDITION
}
