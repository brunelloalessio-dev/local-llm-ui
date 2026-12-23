import { useSyncExternalStore } from 'react'
import { SHEET_CELL_MAX, SHEET_COLUMNS_MAX, SHEET_ROWS_MAX } from '../../../../shared/limits'
import { cutText } from '../../../../shared/validate'

/**
 * Where the cells come from. From a file: whether its text was cut, and whether it could hold formulas (a CSV
 * cannot). From an answer: its chat, and `generic` when the name says nothing of what is inside. From a photo: `doubts`,
 * the row and column of the cells to check.
 */
export type SheetOrigin = {
  cut?: boolean
  formulas?: boolean
  chatId?: string
  generic?: boolean
  doubts?: [number, number][]
}

/**
 * An open sheet: its name, its cells as written, an id that changes at every opening, and what the note under it must
 * say: `rows` when only the first ones are here, `file` when they come from a file, whose formulas are now values.
 * `keptId` is set on a sheet of the collection.
 */
export type OpenSheet = {
  id: number
  name: string
  grid: string[][]
  rows?: number
  file: boolean
  keptId?: string
} & Pick<SheetOrigin, 'chatId' | 'generic' | 'doubts'>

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
 * @param origin - where they come from
 */
export function openSheet(name: string, rows: string[][], origin: SheetOrigin = {}) {
  // ! A table from the model or a document can be huge: the sheet keeps a size its formulas can work on.
  const kept = rows.slice(0, SHEET_ROWS_MAX - 1).map((row) => row.slice(0, SHEET_COLUMNS_MAX - 1))
  const width = Math.max(1, ...kept.map((row) => row.length)) + 1
  const grid = [...kept, []].map((row) =>
    Array.from({ length: width }, (_, column) => cutText(row[column] ?? '', SHEET_CELL_MAX))
  )
  opened += 1
  const cut = rows.length > kept.length || origin.cut
  const { chatId, generic, doubts } = origin
  current = {
    id: opened,
    name,
    grid,
    file: origin.formulas === true,
    chatId,
    generic,
    doubts,
    ...(cut ? { rows: kept.length } : {})
  }
  changed()
}

/**
 * Opens a sheet of the collection, just as it was left.
 *
 * @param keptId - its id there
 * @param name - its name
 * @param cells - its cells, and the places of those still to check
 */
export function openKeptSheet(
  keptId: string,
  name: string,
  { grid, doubts }: { grid: string[][]; doubts?: [number, number][] }
) {
  opened += 1
  current = { id: opened, name, grid, file: false, keptId, doubts }
  changed()
}

/** Closes the sheet; what was changed in it is thrown away, unless it is kept. */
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
