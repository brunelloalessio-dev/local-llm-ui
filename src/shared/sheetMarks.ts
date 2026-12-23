/**
 * The cells of a sheet still to check, which follow their rows and columns when these are added, taken away or sorted.
 * They are kept as a second sheet of the same size, with something written where there is a mark. Logic only.
 */

/** A mark in the second sheet. */
const MARK = '?'

/**
 * The marks of a sheet.
 *
 * @param grid - its cells
 * @param places - the row and column of each cell to check
 * @returns a sheet as big, or undefined when there is nothing to check
 */
export function marksOf(grid: string[][], places: [number, number][] = []): string[][] | undefined {
  const marks = grid.map((row) => row.map(() => ''))
  for (const [row, column] of places) if (marks[row]?.[column] !== undefined) marks[row][column] = MARK
  return places.length ? marks : undefined
}

/** The places of the marks, to save them. @param marks - the marks @returns the row and column of each */
export const placesOf = (marks: string[][] | undefined): [number, number][] =>
  (marks ?? []).flatMap((row, r) => row.flatMap((mark, c): [number, number][] => (mark ? [[r, c]] : [])))

/**
 * Checks the places of some cells.
 *
 * @param value - not trusted
 * @param grid - the cells they are of
 * @returns those that are in it
 */
export const placesFrom = (value: unknown, grid: string[][]): [number, number][] =>
  (Array.isArray(value) ? value : []).flatMap((place): [number, number][] =>
    Array.isArray(place) && grid[place[0]]?.[place[1]] !== undefined ? [[Number(place[0]), Number(place[1])]] : []
  )

/** @param marks - the marks @returns how many cells are left to check */
export const marksLeft = (marks: string[][] | undefined): number => marks?.flat().filter(Boolean).length ?? 0

/** The marks once some cells were written again: those are the person's now. */
export const marksAfter = (marks: string[][] | undefined, before: string[][], after: string[][]) =>
  marks?.map((row, r) => row.map((mark, c) => (before[r]?.[c] === after[r]?.[c] ? mark : '')))

/**
 * Changes the shape of a sheet and of its marks together.
 *
 * @param grid - the cells
 * @param marks - the marks, if there are any
 * @param change - adds, takes away or sorts lines, as in `sheetShape.ts`
 * @param line - what it changes: sorting changes rows
 * @returns both as they are now
 */
export function reshaped(
  grid: string[][],
  marks: string[][] | undefined,
  change: (grid: string[][]) => string[][],
  line: 'row' | 'column'
): { grid: string[][]; marks?: string[][] } {
  const next = change(grid)
  if (!marks || next === grid) return { grid: next, marks }
  if (line === 'column') return { grid: next, marks: change(marks) }
  // ! Rows carry their marks with them, written past the last column where no formula looks.
  const width = grid[0].length
  const beside = change(grid.map((row, r) => [...row, ...marks[r]]))
  return { grid: next, marks: beside.map((row) => row.slice(width)) }
}
