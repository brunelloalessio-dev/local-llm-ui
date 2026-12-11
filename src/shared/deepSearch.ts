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
  }
}
