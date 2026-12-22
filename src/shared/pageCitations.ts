/**
 * The «[pagina N]» marks the model writes after a fact it took from a PDF, turned into links the
 * interface can open. The number is the one the program put in the text (`pdfPages.ts`).
 */

/** The address a citation gets in the Markdown: «#pagina-4», «#capitolo-4». A fragment: it needs no safe-link exception. */
const CITED = /^#(pagina|capitolo)-(\d{1,5})$/

/**
 * Turns every «[pagina N]» of an answer into a Markdown link, leaving code as it is.
 *
 * @param text - the answer in Markdown
 * @returns the same text with the citations as `[pagina N](#pagina-N)`
 * @example linkPageCitations('Vale 3 [pagina 4].') // 'Vale 3 [pagina 4](#pagina-4).'
 */
export function linkPageCitations(text: string): string {
  // Odd pieces are fenced or inline code: a citation shown there is an example, not a link.
  return text
    .split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/)
    .map((piece, index) =>
      index % 2 ? piece : piece.replace(/\[(pagina|capitolo) (\d{1,5})\](?!\()/g, '[$1 $2](#$1-$2)')
    )
    .join('')
}

/**
 * The page a link of `linkPageCitations` points to.
 *
 * @param href - the address of a link
 * @returns the page, starting at 1, or null when it is not a citation
 * @example pageOfHref('#pagina-12') // 12
 */
export function pageOfHref(href: string | undefined): number | null {
  const match = href ? CITED.exec(href) : null
  const page = match ? Number(match[2]) : 0
  return page >= 1 ? page : null
}

/** Whether a citation is of a chapter of a book, not of a page. @param href - the address of a link */
export const citesChapter = (href: string | undefined): boolean => CITED.exec(href ?? '')?.[1] === 'capitolo'
