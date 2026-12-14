// The Wikipedia tool's logic: one search that gives the best article and its opening part, as plain
// text. Logic only, with no Electron and no DOM: only the words searched leave.
import { ONLINE_QUERY_MAX, WIKIPEDIA_TEXT_MAX } from '../limits'
import { cutText, isObject, oneLine } from '../validate'

/**
 * The language of the Wikipedia to read: the two or three letters the model gave, or the one of the computer.
 *
 * @param value - what the model wrote
 * @param fallback - the language of the computer
 * @returns the language code
 * @example wikiLanguage('EN', 'it') // 'en'
 */
export function wikiLanguage(value: unknown, fallback: string): string {
  const written = oneLine(value, 10).toLowerCase()
  return /^[a-z]{2,3}$/.test(written) ? written : fallback
}

/**
 * The words to search, on one line and not too long.
 *
 * @param value - what the model wrote
 * @returns the words, or empty
 */
export const wikiQuery = (value: unknown): string => oneLine(value, ONLINE_QUERY_MAX)

/**
 * The address that searches the article and gives its opening part in one go.
 *
 * @param language - which Wikipedia
 * @param query - what to look for
 * @returns the address
 */
export function wikiUrl(language: string, query: string): string {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    generator: 'search',
    gsrsearch: query,
    gsrlimit: '1',
    prop: 'extracts|info',
    exintro: '1',
    explaintext: '1',
    inprop: 'url',
    redirects: '1'
  })
  return `https://${language}.wikipedia.org/w/api.php?${params}`
}

/**
 * Turns the answer of Wikipedia into what the model reads: title, opening text and address.
 *
 * @param data - the JSON of Wikipedia, not trusted
 * @returns the article, or null when the search found nothing
 */
export function wikiAnswer(data: unknown): { titolo: string; testo: string; url: string; tagliato?: true } | null {
  const pages = isObject(data) && isObject(data.query) && Array.isArray(data.query.pages) ? data.query.pages : []
  const page = pages.find(isObject)
  if (!page) return null
  const text = typeof page.extract === 'string' ? page.extract.trim() : ''
  const url = oneLine(page.fullurl, 500)
  if (!text || !url.startsWith('https://')) return null
  const cut = cutText(text, WIKIPEDIA_TEXT_MAX)
  return {
    titolo: oneLine(page.title, 200),
    testo: cut,
    url,
    ...(cut.length < text.length ? { tagliato: true as const } : {})
  }
}
