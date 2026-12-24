/**
 * A page for paper: a recipe, a list, a sheet, an answer or a menu, all laid out the same way (proposal A of
 * 22/12/2026): title and day on top, one column, boxes to tick with a pen. Logic only.
 */
import { escapeHtml, markdownBody } from './chatPdf'

/** A piece of the page. */
export type PaperPart =
  | { kind: 'heading'; text: string }
  /** Things with a box to tick. */
  | { kind: 'checks'; items: string[] }
  | { kind: 'steps'; items: string[] }
  /** Cells, the first row being the heading. */
  /** `bare` has no heading row: every line is a thing. */
  | { kind: 'table'; rows: string[][]; bare?: true }
  | { kind: 'markdown'; text: string }

/** What goes on paper. `note` stands beside the day, as «Per 4 persone». */
export type PaperPage = { title: string; note?: string; parts: PaperPart[] }

/**
 * A table of things under its heading, for a page where the first line of a table is not a heading of its own.
 *
 * @param title - the heading
 * @param rows - one line a thing
 * @returns the heading and the table, or nothing without lines
 */
export const titledTable = (title: string, rows: string[][]): PaperPart[] =>
  rows.length
    ? [
        { kind: 'heading', text: title },
        { kind: 'table', rows, bare: true }
      ]
    : []

/** The cells of a table that hold something: a sheet has an empty row and column more. */
function filled(rows: string[][]): string[][] {
  const kept = rows.filter((row) => row.some((cell) => cell.trim()))
  const width = Math.max(
    0,
    ...kept.map((row) => row.reduce((last, cell, index) => (cell.trim() ? index + 1 : last), 0))
  )
  return kept.map((row) => Array.from({ length: width }, (_, index) => row[index] ?? ''))
}

/** One piece as HTML. */
function partHtml(part: PaperPart): string {
  if (part.kind === 'heading') return `<h2>${escapeHtml(part.text)}</h2>`
  if (part.kind === 'markdown') return markdownBody(part.text)
  if (part.kind === 'table') {
    const row = (cells: string[], tag: 'th' | 'td') =>
      `<tr>${cells.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join('')}</tr>`
    const lines = filled(part.rows)
    const [head, ...body] = part.bare ? [undefined, ...lines] : lines
    if (!lines.length) return ''
    const heading = head ? `<thead>${row(head, 'th')}</thead>` : ''
    return `<table>${heading}<tbody>${body.map((cells) => row(cells as string[], 'td')).join('')}</tbody></table>`
  }
  const items = part.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')
  return part.kind === 'steps' ? `<ol>${items}</ol>` : `<ul class="checks">${items}</ul>`
}

/**
 * The content of the page. ! Every text is escaped: it may come from the model or from a document.
 *
 * @param page - what goes on paper
 * @param day - the day, already written
 * @returns HTML elements, for the element that is printed
 */
export function paperHtml({ title, note, parts }: PaperPage, day: string): string {
  const line = [note, day].filter(Boolean).join(' · ')
  return `<h1>${escapeHtml(title)}</h1><p class="when">${escapeHtml(line)}</p>${parts.map(partHtml).join('')}`
}
