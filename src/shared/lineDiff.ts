// A line diff for the Coding card: lines removed and added with their numbers, three lines of context
// around each change, and long runs of equal lines folded. It travels to the phone as plain text, one
// line per row, so it stays small and needs nothing to be read.
//
// Rows: `+12\ttext` added (new number) · `-12\ttext` removed (old number) · ` 12\ttext` the same ·
// `@40` forty equal lines folded · `~25` twenty-five more rows not shown.

/** Lines of context kept around a change. */
const CONTEXT = 3

/** Above this many cells the middle is shown as all removed, then all added, instead of compared. */
const COMPARE_CELLS = 2_000_000

/** One line of the result before folding. */
type Row = { mark: ' ' | '-' | '+'; number: number; text: string }

/**
 * Splits a text into lines; an empty text has none, and a last newline makes no extra line.
 *
 * @param text - the text
 * @returns its lines
 */
function linesOf(text: string): string[] {
  if (!text) return []
  const lines = text.split('\n')
  if (lines.at(-1) === '') lines.pop()
  return lines
}

/**
 * Compares the middle part line by line, with the longest common subsequence.
 *
 * @param a - the lines before
 * @param b - the lines after
 * @param start - number of the first line of both, counted from 1
 * @param startAfter - number of the first line after
 * @param cells - the most cells of the comparison table
 * @returns the rows of the middle
 */
function middleRows(a: string[], b: string[], start: number, startAfter: number, cells: number): Row[] {
  /** Rows for the case where every old line was removed. */
  const removedAll = (): Row[] => [
    ...a.map((text, index): Row => ({ mark: '-', number: start + index, text })),
    ...b.map((text, index): Row => ({ mark: '+', number: startAfter + index, text }))
  ]
  if (!a.length || !b.length || a.length * b.length > cells) return removedAll()
  const width = b.length + 1
  // Longest common subsequence of every pair of tails.
  const table = new Uint32Array((a.length + 1) * width)
  for (let i = a.length - 1; i >= 0; i -= 1)
    for (let j = b.length - 1; j >= 0; j -= 1)
      table[i * width + j] =
        a[i] === b[j]
          ? table[(i + 1) * width + j + 1] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + j + 1])
  const rows: Row[] = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      rows.push({ mark: ' ', number: startAfter + j, text: b[j] })
      i += 1
      j += 1
    } else if (i < a.length && (j === b.length || table[(i + 1) * width + j] >= table[i * width + j + 1])) {
      // * Removed lines come before the added ones, as in every diff.
      rows.push({ mark: '-', number: start + i, text: a[i] })
      i += 1
    } else {
      rows.push({ mark: '+', number: startAfter + j, text: b[j] })
      j += 1
    }
  }
  return rows
}

/**
 * The diff of two versions of a file, ready for the card.
 *
 * @param before - the file as it is, empty for a new file
 * @param after - the file as it would be, empty for a deletion
 * @param maxRows - the most rows to show
 * @param cells - above this many, the middle is not compared line by line
 * @returns the rows, one per line (see the top of this file)
 * @example lineDiff('a\nb\n', 'a\nc\n') // ' 1\ta\n-2\tb\n+2\tc'
 */
export function lineDiff(before: string, after: string, maxRows = 300, cells = COMPARE_CELLS): string {
  const a = linesOf(before)
  const b = linesOf(after)
  let head = 0
  while (head < a.length && head < b.length && a[head] === b[head]) head += 1
  let tail = 0
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail])
    tail += 1
  /** Rows for the lines that stayed the same between the two ends. */
  const same = (from: number, to: number, shift: number): Row[] =>
    b.slice(from, to).map((text, index): Row => ({ mark: ' ', number: from + index + 1 + shift, text }))
  const rows: Row[] = [
    ...same(0, head, 0),
    ...middleRows(a.slice(head, a.length - tail), b.slice(head, b.length - tail), head + 1, head + 1, cells),
    ...same(b.length - tail, b.length, 0)
  ]
  return fold(rows, maxRows).join('\n')
}

/**
 * Keeps the changed rows and their context, folding the other equal ones.
 *
 * @param rows - every row
 * @param maxRows - the most rows to show
 * @returns the text rows
 */
function fold(rows: Row[], maxRows: number): string[] {
  const near = Array.from({ length: rows.length }, () => false)
  rows.forEach((row, index) => {
    if (row.mark === ' ') return
    for (let k = Math.max(0, index - CONTEXT); k <= Math.min(rows.length - 1, index + CONTEXT); k += 1) near[k] = true
  })
  const out: string[] = []
  let folded = 0
  for (const [index, row] of rows.entries()) {
    if (!near[index]) {
      folded += 1
      continue
    }
    if (folded) out.push(`@${folded}`)
    folded = 0
    out.push(`${row.mark}${row.number}\t${row.text}`)
  }
  if (folded && out.length) out.push(`@${folded}`)
  if (out.length <= maxRows) return out
  return [...out.slice(0, maxRows), `~${out.length - maxRows}`]
}

/**
 * The same rows as plain text, for the line of work under the answer.
 *
 * @param diff - rows made by {@link lineDiff}
 * @returns readable lines: `+ 12 text`, `… 40`
 */
export const diffAsText = (diff: string): string =>
  diff
    .split('\n')
    .map((row) => (/^[@~]\d+$/.test(row) ? `… ${row.slice(1)}` : row.replace(/^([-+ ])(\d+)\t/, '$1 $2 ')))
    .join('\n')
