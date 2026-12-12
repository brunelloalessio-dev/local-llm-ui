/** What a deep search has done so far in one reply. */
export type SearchEffort = {
  /** Calls to web_search. */
  searches: number
  /** Calls to fetch_page. */
  pages: number
  /** Times the model was already sent back to search more. */
  nudges: number
}

/** The least a deep search does before the model may answer. */
export const DEEP_MIN_SEARCHES = 2
export const DEEP_MIN_PAGES = 4
/** The model is sent back at most this many times: a stubborn one still gets to answer. */
export const DEEP_MAX_NUDGES = 2

/**
 * Tells whether a model that wrote its answer should be sent back to search more.
 * Only when it already searched: a question that needs no search stays unsearched.
 *
 * @param effort - what the reply has done so far
 * @param round - the round that just produced the answer, starting at 1
 * @param maxRounds - how many rounds the reply has in all
 * @returns true to ask for more searching instead of accepting the answer
 * @example
 * needsMoreSearch({ searches: 1, pages: 0, nudges: 0 }, 2, 8) // true
 */
export function needsMoreSearch(effort: SearchEffort, round: number, maxRounds: number): boolean {
  if (effort.searches === 0 || effort.nudges >= DEEP_MAX_NUDGES) return false
  // Leave room for the answer after the extra tool round.
  if (round > maxRounds - 2) return false
  return effort.searches < DEEP_MIN_SEARCHES || effort.pages < DEEP_MIN_PAGES
}

/**
 * Counts the search tools in one round.
 *
 * @param effort - the counters, changed in place
 * @param names - the tool names the model called
 * @returns nothing
 */
export function countSearchCalls(effort: SearchEffort, names: string[]): void {
  for (const name of names) {
    if (name === 'web_search') effort.searches += 1
    else if (name === 'fetch_page') effort.pages += 1
    // A helper has already searched and read in its own context: the model need not search again.
    else if (name === 'delega') {
      effort.searches += 1
      effort.pages += 2
    }
  }
}

/** The part of a step on screen this file reads. */
type SearchTrace = { name: string; failed?: boolean; sources?: { url: string }[] }

/**
 * Lists pages the searches found that were never opened, one site at a time first, so the
 * model can be told exactly what to read instead of searching again.
 *
 * @param traces - the steps of this reply, in order
 * @param count - how many addresses to return at most
 * @returns addresses of unread pages, other sites first
 * @example
 * unreadPages([{ name: 'web_search', sources: [{ url: 'https://a.it/1' }] }], 3) // ['https://a.it/1']
 */
export function unreadPages(traces: SearchTrace[], count: number): string[] {
  const read = new Set<string>()
  const found: string[] = []
  for (const trace of traces) {
    if (trace.failed) continue
    const urls = (trace.sources || []).map((source) => source.url).filter(Boolean)
    if (trace.name === 'fetch_page') urls.forEach((url) => read.add(sameAddress(url)))
    else if (trace.name === 'web_search') found.push(...urls)
  }
  const unread = [...new Set(found)].filter((url) => !read.has(sameAddress(url)))
  const readHosts = new Set([...read].map(hostOf))
  // Sites not read yet come first: the point is to compare different sources.
  const fresh = unread.filter((url) => !readHosts.has(hostOf(url)))
  const firstPerHost = fresh.filter((url, index) => fresh.findIndex((other) => hostOf(other) === hostOf(url)) === index)
  const rest = unread.filter((url) => !firstPerHost.includes(url))
  return [...firstPerHost, ...rest].slice(0, count)
}

/**
 * The host of an address, or the address itself when it does not parse.
 *
 * @param url - an address
 * @returns its host name
 */
function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/**
 * An address without `www.`, a final slash or a `#` part, so a page that was opened after
 * a redirect still counts as the one the search found.
 *
 * @param url - an address
 * @returns the form used to compare two addresses
 */
function sameAddress(url: string): string {
  try {
    const parsed = new URL(url)
    return `${parsed.hostname.replace(/^www\./, '')}${parsed.pathname.replace(/\/$/, '')}${parsed.search}`
  } catch {
    return url
  }
}
