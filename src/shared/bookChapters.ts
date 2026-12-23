/**
 * The chapters of a document kept in a project: those of an ePub, which Fioca writes as «[capitolo N]», or those of the
 * table of contents of a PDF. Logic only.
 */
import { textPages } from './documentCitations'
import { CHAPTER_CHARS_MIN, CHAPTER_TITLE_MAX, CHAPTERS_MAX } from './limits'
import { isObject, oneLine } from './validate'

/** A line of the table of contents of a PDF: a title and its page. ! Stored on disk: the names do not change. */
export type OutlineLine = { title: string; page: number }

/** A chapter: its title, the page or chapter number it starts from, and its text with the marks of the pages. */
export type Chapter = { title: string; from: number; text: string }

/** Reads a table of contents saved with a document, not trusted. */
export function outlineFrom(value: unknown): OutlineLine[] | undefined {
  if (!Array.isArray(value)) return undefined
  const lines = value
    .filter(isObject)
    .map((item) => ({ title: oneLine(item.title, CHAPTER_TITLE_MAX), page: Number(item.page) }))
    .filter(({ title, page }) => title && Number.isInteger(page) && page > 0)
    .slice(0, CHAPTERS_MAX)
  return lines.length ? lines : undefined
}

/** The titles of the chapters of a book, from the line Fioca wrote on top of its text. */
function bookTitles(text: string): Map<number, string> {
  const list = /^Capitoli: (.*)$/m.exec(text.slice(0, text.search(/^\[capitolo \d/m)))?.[1] ?? ''
  return new Map(
    [...list.matchAll(/(?:^|; )(\d+)\) (.*?)(?=; \d+\) |$)/g)].map(([, number, title]) => [Number(number), title])
  )
}

/** Titles that open or close a book and are not studied. */
const AROUND =
  /^(?:copertina|frontespizio|colophon|indice(?: .*)?|sommario|dedica|ringraziamenti|bibliografia|crediti|cover|title page|copyright(?: .*)?|contents|table of contents|dedication|acknowledg(?:e)?ments|bibliography|index)$/i

/**
 * The chapters of a document, in order. Those with almost no words (the title of a part) are left out.
 *
 * @param doc - its text, and for a PDF its table of contents
 * @returns the chapters; none for a document that is not a book
 */
export function chaptersOf(doc: { text: string; outline?: OutlineLine[] }): Chapter[] {
  const pages = textPages(doc.text).filter((part): part is { page: number; text: string } => part.page !== null)
  const worth = ({ title, text }: Chapter) => text.length >= CHAPTER_CHARS_MIN && !AROUND.test(title.trim())
  if (/^\[capitolo \d/m.test(doc.text)) {
    const titles = bookTitles(doc.text)
    return pages
      .map(({ page, text }) => ({
        title: oneLine(titles.get(page) ?? text.split('\n')[0], CHAPTER_TITLE_MAX),
        from: page,
        text
      }))
      .filter(worth)
  }
  const lines = [...(doc.outline ?? [])].sort((a, b) => a.page - b.page)
  return lines
    .map(({ title, page }, index) => {
      // Two chapters on one page share it: the end of the first and the start of the second cannot be told apart.
      const next = lines[index + 1]?.page ?? Infinity
      const own = pages.filter((part) => part.page >= page && (part.page < next || part.page === page))
      return { title, from: page, text: own.map((part) => `[pagina ${part.page}]\n${part.text}`).join('\n\n') }
    })
    .filter(worth)
}

/** Whether a document has chapters to review, without cutting it: asked for every document of a list. */
export const hasChapters = (doc: { text: string; outline?: OutlineLine[] }): boolean =>
  (doc.outline?.length ?? 0) > 1 || /^\[capitolo 2\]/m.test(doc.text)

/**
 * The lines of a table of contents that are chapters: the first level with at least two, looking inside a single
 * heading that holds all the others.
 *
 * @param tree - the table, as pdf.js gives it, with the page of each line already found
 * @returns the lines
 */
export function outlineChapters(tree: OutlineNode[]): OutlineLine[] {
  let level = tree
  while (level.length === 1 && level[0].items.length) level = level[0].items
  return outlineFrom(level.map(({ title, page }) => ({ title, page }))) ?? []
}

/** A line of the table of contents of a PDF, with those under it. The page is 0 when it points nowhere. */
export type OutlineNode = OutlineLine & { items: OutlineNode[] }
