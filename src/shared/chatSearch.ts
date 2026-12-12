/**
 * What the search field of the sidebar understands: free words, plus `modello:` (a part of the model's name),
 * `dopo:` and `prima:` (a day, as `2026-12-01`). Logic only, with no DOM.
 */

/** The search split into its parts. */
export type ChatSearch = {
  /** The free words, trimmed and lowercase. */
  words: string
  /** A part of the name of the model, lowercase; empty if not asked. */
  model: string
  /** Only chats changed from the start of this day, in milliseconds; 0 if not asked. */
  after: number
  /** Only chats changed up to the end of this day, in milliseconds; 0 if not asked. */
  before: number
}

/**
 * Local midnight of a day written as `YYYY-MM-DD`.
 *
 * @param text - the day
 * @returns the moment in milliseconds, or null if it is not a real day
 */
function dayStart(text: string): number | null {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text)
  if (!match) return null
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(year, month - 1, day)
  return date.getMonth() === month - 1 && date.getDate() === day ? date.getTime() : null
}

/**
 * Splits what was typed into words and filters. A filter that cannot be read stays among the words.
 *
 * @param query - the search field as written
 * @returns the parts of the search
 * @example parseChatSearch('fattura modello:gemma dopo:2026-12-01') // words 'fattura', model 'gemma', after the 1st
 */
export function parseChatSearch(query: string): ChatSearch {
  const search: ChatSearch = { words: '', model: '', after: 0, before: 0 }
  const rest: string[] = []
  for (const piece of query.trim().split(/\s+/)) {
    const match = /^(modello|model|dopo|after|prima|before):(.+)$/i.exec(piece)
    const key = match?.[1].toLowerCase()
    const value = match?.[2] ?? ''
    const day = key && !key.startsWith('mod') ? dayStart(value) : null
    if (key && key.startsWith('mod')) search.model = value.toLocaleLowerCase('it')
    else if (day !== null && (key === 'dopo' || key === 'after')) search.after = day
    // The whole day counts: the end is the start of the next one.
    else if (day !== null) search.before = day + 24 * 60 * 60 * 1000 - 1
    else rest.push(piece)
  }
  search.words = rest.join(' ').trim().toLocaleLowerCase('it')
  return search
}

/**
 * Whether a chat passes the filters of a search (the free words are looked at elsewhere).
 *
 * @param search - the parsed search
 * @param chat - the model and the last change of the chat
 * @returns true if the chat fits
 */
export function passesFilters(search: ChatSearch, chat: { model: string; updatedAt: number }): boolean {
  if (search.model && !chat.model.toLocaleLowerCase('it').includes(search.model)) return false
  if (search.after && chat.updatedAt < search.after) return false
  if (search.before && chat.updatedAt > search.before) return false
  return true
}

/**
 * Whether the search asks for something.
 *
 * @param search - the parsed search
 * @returns true if there are words or at least one filter
 */
export const isSearching = (search: ChatSearch): boolean =>
  Boolean(search.words || search.model || search.after || search.before)
