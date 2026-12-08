import { xmlPieces } from './xml'

/** Parts whose content is not part of what one reads: settings, old copies of moved or drawn text. */
const SKIPPED = new Set(['rPr', 'tabs', 'moveFrom', 'Fallback', 'pPrChange'])

/**
 * The text of a Word document: paragraphs and lists one per line, table cells separated by « | ».
 * Headers, footnotes, comments and pictures are not read; text deleted with tracked changes neither.
 *
 * @param xml The content of `word/document.xml`.
 * @returns The text.
 */
export function docxText(xml: string): string {
  const lines: string[] = []
  // One entry per open table (they can be nested): the cells of the current row.
  const rows: string[][] = []
  const cells: string[][] = []
  let paragraph = ''
  let listItem = false
  let inText = false
  let skipped = 0

  /**
   * Puts a finished line in the cell being read, or in the document.
   *
   * @param line The line.
   */
  const add = (line: string) => (cells.at(-1) ?? lines).push(line)

  for (const piece of xmlPieces(xml)) {
    if (piece.kind === 'text') {
      if (inText && !skipped) paragraph += piece.text
      continue
    }
    const { kind, name } = piece
    if (SKIPPED.has(name)) skipped += kind === 'open' ? 1 : -1
    if (skipped) continue
    if (kind === 'open') {
      if (name === 't') inText = true
      else if (name === 'tab') paragraph += '\t'
      else if (name === 'br' || name === 'cr') paragraph += '\n'
      else if (name === 'numPr') listItem = true
      else if (name === 'tr') rows.push([])
      else if (name === 'tc') cells.push([])
    } else if (name === 't') {
      inText = false
    } else if (name === 'p') {
      add(listItem && paragraph ? `- ${paragraph}` : paragraph)
      paragraph = ''
      listItem = false
    } else if (name === 'tc') {
      const cell = cells.pop()
      rows.at(-1)?.push((cell ?? []).filter(Boolean).join(' '))
    } else if (name === 'tr') {
      const row = rows.pop()
      if (row?.some(Boolean)) add(row.join(' | '))
    }
  }
  return lines.join('\n')
}
