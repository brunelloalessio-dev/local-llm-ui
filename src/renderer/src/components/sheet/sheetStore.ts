import { useSyncExternalStore } from 'react'
import { SHEET_CELL_MAX, SHEET_COLUMNS_MAX, SHEET_ROWS_MAX } from '../../../../shared/limits'
import { cutText } from '../../../../shared/validate'

/** A sheet opened from a table: its name, its cells as written, and an id that changes at every opening. */
export type OpenSheet = { id: number; name: string; grid: string[][] }

let current: OpenSheet | null = null
let opened = 0
const listeners = new Set<() => void>()

/**
 * Tells the screen that the open sheet changed.
 */
function changed() {
  for (const listener of listeners) listener()
}

/**
 * Opens a table as a sheet, with an empty row and column more for totals and notes.
 *
 * @param name - the name of the sheet and of the downloaded file
 * @param rows - the cells, row 1 being the heading
 */
export function openSheet(name: string, rows: string[][]) {
  // ! A table from the model or a document can be huge: the sheet keeps a size its formulas can work on.
  const kept = rows.slice(0, SHEET_ROWS_MAX - 1).map((row) => row.slice(0, SHEET_COLUMNS_MAX - 1))
  const width = Math.max(1, ...kept.map((row) => row.length)) + 1
  const grid = [...kept, []].map((row) =>
    Array.from({ length: width }, (_, column) => cutText(row[column] ?? '', SHEET_CELL_MAX))
  )
  opened += 1
  current = { id: opened, name, grid }
  changed()
}

/** Closes the sheet; what was changed in it is thrown away. */
export function closeSheet() {
  current = null
  changed()
}

/**
 * The sheet open on screen.
 *
 * @returns it, or null
 */
export function useOpenSheet(): OpenSheet | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current
  )
}
