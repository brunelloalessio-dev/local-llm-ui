/**
 * The pages of the project documents an answer may cite. The search keeps, on its step above the
 * answer, which document each page comes from; a «[pagina N]» in the answer then opens that document
 * at that page, in the window only. Logic only, with no Electron and no DOM.
 */
import { DOCUMENT_NAME_MAX, DOCUMENT_SEARCH_RESULTS } from './limits'
import { fold } from './memorySearch'
import { LEADING_MARK, PART_MARK } from './partMark'
import type { DocumentHit } from './projectDocuments'
import { isObject, oneLine } from './validate'

/** A page of a project document found by a search. ! Stored on disk with the step: the names do not change. */
export type CitedPage = { document: string; page: number }

/** Whether a file is a book, which is cited by chapters. @param name - its name */
export const isBook = (name: string): boolean => /\.epub$/i.test(name)

/** How many pages one step keeps: one search gives at most this many pieces. */
const PAGES_PER_STEP = DOCUMENT_SEARCH_RESULTS

/**
 * The pages of the pieces found, best first, each once. Pieces without a page (a Word file, a text) give none.
 *
 * @param hits - what the search found, best first
 * @returns the document and page of each piece with a page
 * @example citedPages([{ name: 'Polizza.pdf', page: 4, text: '…' }]) // [{ document: 'Polizza.pdf', page: 4 }]
 */
export function citedPages(hits: DocumentHit[]): CitedPage[] {
  const out: CitedPage[] = []
  for (const hit of hits) {
    if (!hit.page || out.some((cited) => cited.document === hit.name && cited.page === hit.page)) continue
    out.push({ document: hit.name, page: hit.page })
  }
  return out.slice(0, PAGES_PER_STEP)
}

/**
 * The pages a saved step holds, keeping only the well-formed ones: it comes from disk or a copy.
 *
 * @param value - the `pages` of a step, not trusted
 * @returns the pages
 */
export function readCitedPages(value: unknown): CitedPage[] {
  if (!Array.isArray(value)) return []
  const out: CitedPage[] = []
  for (const item of value.slice(0, PAGES_PER_STEP)) {
    if (!isObject(item)) continue
    const document = oneLine(item.document, DOCUMENT_NAME_MAX)
    const page = item.page
    if (document && typeof page === 'number' && Number.isInteger(page) && page > 0) out.push({ document, page })
  }
  return out
}

/**
 * The project document a «[pagina N]» of an answer points to: the best piece with that page among the
 * searches of the answer. When two documents have that page, the one found first wins; when none has it
 * (the model named a page next to the one found), the first document found, so the chip never does nothing.
 *
 * @param steps - the steps above the answer
 * @param page - the page the answer cites
 * @param chapter - true for a «[capitolo N]», which only a book has
 * @returns the name of the document, or null when no search of the answer found a page
 * @example documentAtPage([{ pages: [{ document: 'Polizza.pdf', page: 4 }] }], 4) // 'Polizza.pdf'
 */
export function documentAtPage(steps: { pages?: unknown }[] | undefined, page: number, chapter = false): string | null {
  const found = (steps ?? [])
    .flatMap((step) => readCitedPages(step.pages))
    .filter(({ document }) => isBook(document) === chapter)
  return (found.find((cited) => cited.page === page) ?? found[0])?.document ?? null
}

/** A page of a document's text, for the viewer. `page` is null for the text before any mark, or without pages. */
export type TextPage = { page: number | null; text: string }

/**
 * The text of a document cut at its «[pagina N]» marks, so the viewer can open it at a page.
 *
 * @param text - the text Fioca kept of the document
 * @returns the pages in order; a single page with no number when the text has no marks
 * @example textPages('[pagina 1]\nCiao\n\n[pagina 2]\nMondo') // [{ page: 1, text: 'Ciao' }, { page: 2, text: 'Mondo' }]
 */
export function textPages(text: string): TextPage[] {
  const out: TextPage[] = []
  const marks = new RegExp(LEADING_MARK, 'gm')
  let page: number | null = null
  let start = 0
  for (let match = marks.exec(text); match; match = marks.exec(text)) {
    const body = text.slice(start, match.index).trim()
    if (body) out.push({ page, text: body })
    page = Number(match[2])
    start = match.index + match[0].length
  }
  const rest = text.slice(start).trim()
  if (rest) out.push({ page, text: rest })
  return out
}

/** What a figure in common is worth, in words: «250» says more about a page than «euro». */
const FIGURE_WEIGHT = 3
/** What the name of the file beside the citation is worth: more than most words in common. */
const NAME_WEIGHT = 8

/**
 * Whether a text names a file, as a whole word. ! A name of one or two characters («1.pdf») is in any amount.
 *
 * @param text - the text, folded
 * @param name - the name of the file, folded, without its ending
 */
const names = (text: string, name: string): boolean =>
  name.length > 2 &&
  text
    .split(name)
    .some(
      (before, at, all) => at < all.length - 1 && !/[\p{L}\p{N}]$/u.test(before) && !/^[\p{L}\p{N}]/u.test(all[at + 1])
    )

/**
 * Which of the attached PDFs a «[pagina N]» of an answer comes from: the one whose page N shares the most words and
 * figures with the lines that cite it, or whose name is written there. The marks do not say the document.
 *
 * @param pdfs - name and text of each PDF, the most likely first
 * @param page - the page cited
 * @param answer - the whole answer
 * @returns the place of the PDF in the list; the first one when nothing tells them apart
 */
export function pdfAtPage(pdfs: { name: string; text: string }[], page: number, answer: string): number {
  if (pdfs.length < 2) return 0
  const lines = answer
    .split('\n')
    .filter((line) => line.includes(`[pagina ${page}]`) || line.includes(`[capitolo ${page}]`))
  const cited = fold((lines.length ? lines.join('\n') : answer).replace(new RegExp(PART_MARK, 'g'), ' '))
  const words = new Set(cited.match(/\p{L}{4,}|\d[\d.,]*\d|\d/gu) ?? [])
  const scores = pdfs.map((pdf) => {
    const text = textPages(pdf.text).find((item) => item.page === page)?.text
    if (text === undefined) return -1
    const held = new Set(fold(text).match(/\p{L}{4,}|\d[\d.,]*\d|\d/gu) ?? [])
    const named = names(cited, fold(pdf.name).replace(/\.(?:pdf|epub)$/, '')) ? NAME_WEIGHT : 0
    return [...words].reduce((sum, word) => sum + (held.has(word) ? (/^\d/.test(word) ? FIGURE_WEIGHT : 1) : 0), named)
  })
  return scores.indexOf(Math.max(...scores))
}
