// The screen that says what is new after an update. Its lines are in `lingue/*/news.ts`.

/**
 * The release whose news the lines tell. Change it together with the lines, only when a release has
 * something worth showing: whoever already saw this edition is not shown it again.
 */
export const NEWS_EDITION: string = '2.7.0'

/**
 * The one edition told as a story of cards instead of the timeline: 2.0. When `NEWS_EDITION` moves on,
 * the timeline comes back by itself.
 */
export const NEWS_STORY: string = '2.0.0'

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

/** Most editions shown together: whoever skipped more finds the rest in the release page. */
export const NEWS_MAX_EDITIONS = 5

/** The little picture beside a line of news; the screen maps each name to an icon. */
export type NewsIcon =
  | 'timer'
  | 'keyboard'
  | 'share'
  | 'shortcuts'
  | 'quick'
  | 'link'
  | 'bell'
  | 'steps'
  | 'services'
  | 'scan'
  | 'thumbs'
  | 'cloud'
  | 'search'

/** One line of news. */
export interface NewsLine {
  icon: NewsIcon
  text: string
}

/** One release's news, in a language. */
export interface NewsEdition {
  /** The version, as `1.55.0`. */
  v: string
  lines: NewsLine[]
}

/**
 * Compares two versions written as `major.minor.patch`.
 *
 * @param a first version
 * @param b second version
 * @returns a positive number if `a` is newer, negative if older, 0 if equal
 */
export function compareVersions(a: string, b: string): number {
  const left = a.split('.').map(Number)
  const right = b.split('.').map(Number)
  for (let i = 0; i < 3; i += 1) {
    const diff = (left[i] || 0) - (right[i] || 0)
    if (diff) return diff
  }
  return 0
}

/**
 * The editions to show: those newer than the last one this device saw, so that whoever skipped some
 * updates does not lose the news in between. With nothing newer (the screen was opened from Settings,
 * or the version is unknown) it is the latest edition alone.
 *
 * @param editions all the editions, newest first
 * @param seen edition this device saw last, null if none
 * @returns at most `NEWS_MAX_EDITIONS` editions, newest first
 * @example newsToShow(editions, '1.53.0') // the editions after 1.53.0
 */
export function newsToShow(editions: NewsEdition[], seen: string | null): NewsEdition[] {
  return (freshEditions(editions, seen) ?? editions.slice(0, 1)).slice(0, NEWS_MAX_EDITIONS)
}

/**
 * The editions newer than the last one seen, or null when that version is unknown or nothing is newer.
 *
 * @param editions all the editions, newest first
 * @param seen edition this device saw last, null if none
 * @returns the newer editions, newest first, or null
 */
function freshEditions(editions: NewsEdition[], seen: string | null): NewsEdition[] | null {
  if (!seen || !/^\d+\.\d+\.\d+$/.test(seen)) return null
  const fresh = editions.filter((e) => compareVersions(e.v, seen) > 0)
  return fresh.length ? fresh : null
}

/**
 * Whether more editions were skipped than `newsToShow` can tell, so the screen points to the release page.
 *
 * @param editions all the editions, newest first
 * @param seen edition this device saw last, null if none
 * @returns true if some news is left out
 * @example newsCutOff(editions, '1.9.0') // true when more than five editions came after 1.9.0
 */
export function newsCutOff(editions: NewsEdition[], seen: string | null): boolean {
  return (freshEditions(editions, seen)?.length ?? 0) > NEWS_MAX_EDITIONS
}
