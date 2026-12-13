// Comparing two documents without a model: the text is cut into short lines, then `lineDiff` does the rest.
import { lineDiff } from './lineDiff'
import { COMPARE_CELLS_MAX, COMPARE_ROWS_MAX } from './limits'

/**
 * The text as short lines. A PDF gives one long line per page: cut at the ends of sentences, a
 * changed price shows as one changed sentence and not as a changed page.
 *
 * @param text - the text of a document
 * @returns one sentence or short line per line, without empty ones
 */
export function comparable(text: string): string {
  return text
    .split('\n')
    .flatMap((line) => line.split(/(?<=[.;:!?])\s+/))
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
}

/**
 * The differences between two documents.
 *
 * @param before - the first text
 * @param after - the second text
 * @returns the rows of `lineDiff`, and how many separate places changed
 * @example compareDocuments('A. B.', 'A. C.').changes // 1
 */
export function compareDocuments(before: string, after: string): { diff: string; changes: number } {
  // * Every row first: the places are counted on the whole comparison, then the rows shown are cut.
  const rows = lineDiff(comparable(before), comparable(after), Infinity, COMPARE_CELLS_MAX).split('\n')
  let changes = 0
  let inside = false
  for (const row of rows) {
    const changed = row.startsWith('+') || row.startsWith('-')
    if (changed && !inside) changes += 1
    inside = changed
  }
  const hidden = rows.length - COMPARE_ROWS_MAX
  const shown = hidden > 0 ? [...rows.slice(0, COMPARE_ROWS_MAX), `~${hidden}`] : rows
  return { diff: shown.join('\n'), changes }
}
