// The words that changed inside a changed row of `lineDiff`, for the comparison of two documents.
import { diffWords } from 'diff'

/** A piece of a row: its text, and whether it is what changed in that row. */
export type RowPart = { text: string; changed: boolean }

/** A row of `lineDiff` with its number: mark, number, text. */
const ROW = /^([-+ ])(\d+)\t(.*)$/s

/**
 * Splits two rows that stand for the same sentence into what stayed and what changed.
 *
 * @param before - the row that was removed
 * @param after - the row that took its place
 * @returns the pieces of each: the removed words are marked in `before`, the new ones in `after`
 * @example wordParts('costa 10 euro', 'costa 12 euro').after // [{…'costa '}, {…'12', changed}, {…' euro'}]
 */
export function wordParts(before: string, after: string): { before: RowPart[]; after: RowPart[] } {
  const parts = diffWords(before, after)
  return {
    before: parts.filter((part) => !part.added).map((part) => ({ text: part.value, changed: part.removed === true })),
    after: parts.filter((part) => !part.removed).map((part) => ({ text: part.value, changed: part.added === true }))
  }
}

/**
 * Finds the rows of a diff that replace one another (a run of removed rows followed by added ones) and
 * marks the words that differ, row to row in order. A removed row with no partner stays whole.
 *
 * @param diff - rows made by `lineDiff`
 * @returns the pieces of each row that has a partner, by its position in the diff
 * @example changedWords('-1\tcosta 10\n+1\tcosta 12')[0] // [{ text: 'costa ', changed: false }, …]
 */
export function changedWords(diff: string): Map<number, RowPart[]> {
  const rows = diff.split('\n')
  const found = new Map<number, RowPart[]>()
  let index = 0
  while (index < rows.length) {
    const removed: number[] = []
    while (rows[index]?.startsWith('-') && ROW.test(rows[index])) removed.push(index++)
    const added: number[] = []
    while (removed.length && rows[index]?.startsWith('+') && ROW.test(rows[index])) added.push(index++)
    if (!removed.length) {
      index += 1
      continue
    }
    for (let pair = 0; pair < Math.min(removed.length, added.length); pair += 1) {
      const split = wordParts(ROW.exec(rows[removed[pair]])![3], ROW.exec(rows[added[pair]])![3])
      found.set(removed[pair], split.before)
      found.set(added[pair], split.after)
    }
  }
  return found
}
