/** Whether the words a model says it copied from a document are really there, and on which page. Logic only. */
import { textPages } from './documentCitations'
import { QUOTE_WORDS_MIN } from './limits'
import { fold } from './memorySearch'

/** A text as its words only: no capitals, accents, signs, line breaks, nor words cut at the end of a line. */
const bare = (text: string): string =>
  ` ${(
    fold(text)
      .replace(/(\p{L})-\s*\n\s*(\p{L})/gu, '$1$2')
      .match(/[\p{L}\p{N}]+/gu) ?? []
  ).join(' ')} `

/** Where some copied words are: `page` is null in a document without pages. */
export type QuotePlace = { page: number | null }

/**
 * Finds some copied words in a document. A quote shortened with «…» is there when every piece of it is on that page.
 *
 * @param text - the document, with its «[pagina N]» marks
 * @returns the function that looks for a quote: its place, or null when it is not there
 * @example quoteFinder('[pagina 2]\nDisdetta sessanta giorni prima')('sessanta giorni prima') // { page: 2 }
 */
export function quoteFinder(text: string): (quote: string) => QuotePlace | null {
  const pages = textPages(text).map(({ page, text }) => ({ page, words: bare(text) }))
  // A sentence may go on in the next page: it belongs to the one where it starts.
  const joined = pages.map(({ page, words }, index) => ({
    page,
    words: `${words.trimEnd()}${pages[index + 1]?.words ?? ' '}`
  }))
  return (quote) => {
    const pieces = quote
      .split(/…|\.{3}|\[…\]/)
      .map(bare)
      .filter((piece) => piece.trim())
    if (pieces.join(' ').trim().split(/\s+/).length < QUOTE_WORDS_MIN) return null
    /** The first page with every piece. */
    const holds = (among: typeof pages) => among.find(({ words }) => pieces.every((piece) => words.includes(piece)))
    const found = holds(pages) ?? holds(joined)
    return found ? { page: found.page } : null
  }
}
