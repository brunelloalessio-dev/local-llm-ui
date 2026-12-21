/**
 * Rows and columns of the sheet added, taken away and sorted, with the formulas that follow them. Each change gives
 * a new sheet and leaves the one it started from as it was: going back only needs to keep the old ones.
 */
import { SHEET_CELL_MAX, SHEET_COLUMNS_MAX, SHEET_ROWS_MAX } from './limits'
import { letter } from './office/workbook'
import { cellResult, type CellResult } from './sheetFormula'
import { columnIndex } from './sheetParse'
import { dateText } from './sheetValue'
import { compareCells } from './tableSort'

/** What a line of the sheet is. */
export type Line = 'row' | 'column'

/** One written cell of a formula: whether its letters and its number are fixed by a dollar, and where it points. */
type Reference = { column: number; row: number; fixedColumn: string; fixedRow: string }

/** A text, which is left alone, or a cell or range outside any text. */
const REFERENCES =
  /"(?:[^"]|"")*"|(?<![\w.$])(\$?)([A-Za-z]{1,2})(\$?)(\d+)(?::(\$?)([A-Za-z]{1,2})(\$?)(\d+))?(?![\w.(])/g

/** What a formula shows in place of a cell that is gone. */
const GONE = '#RIF!'

/** Writes a cell back. */
const written = (at: Reference): string => `${at.fixedColumn}${letter(at.column)}${at.fixedRow}${at.row + 1}`

/**
 * Rewrites the cells a formula names.
 *
 * @param formula - the text of the cell; one that is not a formula comes back as it is
 * @param change - from the ends of a range (twice the same for a cell) to the new ones, or null when they are gone
 * @returns the formula
 */
function rewrite(formula: string, change: (from: Reference, to: Reference) => [Reference, Reference] | null): string {
  if (!formula.trim().startsWith('=')) return formula
  return formula.replace(REFERENCES, (all: string, ...found: (string | undefined)[]) => {
    const [d1, c1, d2, r1, d3, c2, d4, r2] = found
    if (!c1 || !r1) return all
    const from = { column: columnIndex(c1), row: Number(r1) - 1, fixedColumn: d1 ?? '', fixedRow: d2 ?? '' }
    const to =
      c2 && r2 ? { column: columnIndex(c2), row: Number(r2) - 1, fixedColumn: d3 ?? '', fixedRow: d4 ?? '' } : from
    const next = change(from, to)
    if (!next) return GONE
    return to === from ? written(next[0]) : `${written(next[0])}:${written(next[1])}`
  })
}

/** A formula never grows past what a cell may hold. */
const mapCells = (grid: string[][], change: (cell: string, row: number) => string): string[][] =>
  grid.map((cells, row) => cells.map((cell) => change(cell, row).slice(0, SHEET_CELL_MAX)))

/**
 * Adds an empty row or column.
 *
 * @param grid - the sheet
 * @param line - what to add
 * @param at - its place, from 0: what was there moves on
 * @returns the new sheet, or the same one when it is as big as it may be
 */
export function addLine(grid: string[][], line: Line, at: number): string[][] {
  if (line === 'row' ? grid.length >= SHEET_ROWS_MAX : grid[0].length >= SHEET_COLUMNS_MAX) return grid
  const push = (end: Reference): Reference => (end[line] >= at ? { ...end, [line]: end[line] + 1 } : end)
  const moved = mapCells(grid, (cell) => rewrite(cell, (from, to) => [push(from), push(to)]))
  if (line === 'row') return [...moved.slice(0, at), grid[0].map(() => ''), ...moved.slice(at)]
  return moved.map((cells) => [...cells.slice(0, at), '', ...cells.slice(at)])
}

/**
 * Takes a row or a column away. A formula that named one of its cells says so; a range gets shorter.
 *
 * @param grid - the sheet
 * @param line - what to take away
 * @param at - its place, from 0
 * @returns the new sheet, or the same one when it is the last left
 */
export function removeLine(grid: string[][], line: Line, at: number): string[][] {
  if ((line === 'row' ? grid.length : grid[0].length) <= 1) return grid
  const pull = (end: Reference, last: boolean): Reference =>
    end[line] > at || (last && end[line] === at) ? { ...end, [line]: end[line] - 1 } : end
  const left =
    line === 'row' ? grid.filter((_, row) => row !== at) : grid.map((cells) => cells.filter((_, c) => c !== at))
  return mapCells(left, (cell) =>
    rewrite(cell, (from, to) => {
      const [first, last] = from[line] <= to[line] ? [from, to] : [to, from]
      return first[line] === at && last[line] === at ? null : [pull(first, false), pull(last, true)]
    })
  )
}

/**
 * Whether a formula of this row is a total, which must stay under what it adds up: it names other rows. Rows fixed by
 * a dollar, such as a rate, do not make one when the formula names its own row too.
 */
const isTotal = (cells: string[], row: number): boolean =>
  cells.some((cell) => {
    let [own, others, fixed] = [false, false, false]
    rewrite(cell, (from, to) => {
      for (const end of [from, to]) {
        if (end.row === row) own = true
        else if (end.fixedRow) fixed = true
        else others = true
      }
      return [from, to]
    })
    return others || (fixed && !own)
  })

/** Whether a result is nothing to sort by: such rows go to the bottom, whichever way the others go. */
const isBlank = (result: CellResult): boolean => 'error' in result || ('text' in result && !result.text.trim())

/** The text a result is compared by. A day becomes the way tables write it, so that it meets the written ones. */
function comparable(result: CellResult): string {
  if ('number' in result) return result.date ? dateText(result.number, 'it') : String(result.number).replace('.', ',')
  return 'text' in result ? result.text : ''
}

/**
 * Sorts the rows of the table by a column. The heading stays on top; the table ends at the first empty row, or at the
 * first with a formula over other rows, and what follows stays where it is.
 *
 * @param grid - the sheet
 * @param column - the column to sort by, from 0
 * @param way - `up` from the smallest, `down` from the biggest
 * @returns the new sheet, or the same one when it is already in order
 */
export function sortByColumn(grid: string[][], column: number, way: 'up' | 'down'): string[][] {
  const after = grid.findIndex((cells, row) => row > 0 && (cells.every((cell) => !cell.trim()) || isTotal(cells, row)))
  const end = after < 0 ? grid.length : after
  const rows = Array.from({ length: Math.max(0, end - 1) }, (_, index) => {
    const result = cellResult(grid, index + 1, column)
    return { from: index + 1, blank: isBlank(result), key: comparable(result) }
  })
  rows.sort((a, b) => {
    if (a.blank || b.blank) return Number(a.blank) - Number(b.blank)
    return way === 'up' ? compareCells(a.key, b.key) : compareCells(b.key, a.key)
  })
  if (rows.every(({ from }, index) => from === index + 1)) return grid
  const sorted = rows.map(({ from }, index) =>
    // A formula over its own row goes on reading its own row.
    grid[from].map((cell) => {
      const move = (end: Reference): Reference => (end.row === from && !end.fixedRow ? { ...end, row: index + 1 } : end)
      return rewrite(cell, (first, last) => [move(first), move(last)])
    })
  )
  return [grid[0], ...sorted, ...grid.slice(end)]
}
