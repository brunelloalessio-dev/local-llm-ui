/**
 * The collection: sheets, tables and charts a person keeps, to find them again from any device. They stay in the
 * data file, with copies and encryption like the chats. Logic only, with no Electron and no DOM.
 */
import { parseChart } from './chart'
import {
  CHART_SOURCE_MAX,
  KEPT_CHARS_MAX,
  KEPT_MAX,
  KEPT_NAME_MAX,
  SHEET_CELL_MAX,
  SHEET_COLUMNS_MAX,
  SHEET_ROWS_MAX
} from './limits'
import { placesFrom } from './sheetMarks'
import { isObject, isText, oneLine } from './validate'

export const KEPT_KINDS = ['sheet', 'table', 'chart'] as const
export type KeptKind = (typeof KEPT_KINDS)[number]

/** One kept thing. ! Stored on disk: the names do not change. */
export type KeptThing = {
  id: string
  kind: KeptKind
  name: string
  /** When it was kept or last changed, in milliseconds since 1970. */
  at: number
  /** The chat it comes from. */
  chatId?: string
  /** The cells as written, formulas included, of a sheet or a table. Row 1 is the heading. */
  grid?: string[][]
  /** The row and column of the cells read badly on a photo, still to check. */
  doubts?: [number, number][]
  /** The data of a chart, as the model wrote it. */
  chart?: string
}

/** A kept thing in the list: without what is inside, and with the title of its chat when it is still there. */
export type KeptEntry = Pick<KeptThing, 'id' | 'kind' | 'name' | 'at'> & { chat?: string }

/** Why something cannot be kept: it is not what it says, it is too big, or there are too many already. */
export type KeepProblem = 'wrong' | 'big' | 'full'

/**
 * The cells of a sheet sent by a page or read from disk.
 *
 * @param value - not trusted
 * @returns the cells, or null when they are not a sheet
 */
export function gridFrom(value: unknown): string[][] | null {
  if (!Array.isArray(value) || !value.length || value.length > SHEET_ROWS_MAX) return null
  const good = value.every(
    (row) =>
      Array.isArray(row) &&
      row.length > 0 &&
      row.length <= SHEET_COLUMNS_MAX &&
      row.every((cell) => isText(cell) && cell.length <= SHEET_CELL_MAX)
  )
  return good ? (value as string[][]) : null
}

/** How many characters are written in some cells. */
const sizeOf = (grid: string[][]): number => grid.reduce((sum, row) => sum + row.reduce((n, c) => n + c.length, 0), 0)

/** Whether some cells are few enough to be kept. */
export const fitsKept = (grid: string[][]): boolean => sizeOf(grid) <= KEPT_CHARS_MAX

/**
 * What is inside a kept thing, checked for its kind.
 *
 * @param value - an object with `kind` and `grid` or `chart`, not trusted
 * @returns the kind and its content, or why not
 */
export function keptContent(
  value: Record<string, unknown>
): Pick<KeptThing, 'kind' | 'grid' | 'doubts' | 'chart'> | { error: KeepProblem } {
  const kind = KEPT_KINDS.find((known) => known === value.kind)
  if (kind === 'chart') {
    const good = isText(value.chart) && value.chart.length <= CHART_SOURCE_MAX && parseChart(value.chart)
    return good ? { kind, chart: value.chart as string } : { error: 'wrong' }
  }
  const grid = kind && gridFrom(value.grid)
  if (!kind || !grid) return { error: 'wrong' }
  const doubts = placesFrom(value.doubts, grid)
  return fitsKept(grid) ? { kind, grid, ...(doubts.length > 0 && { doubts }) } : { error: 'big' }
}

/**
 * The collection read from disk or a copy, keeping only the well-formed things.
 *
 * @param value - what was stored, not trusted
 * @returns at most `KEPT_MAX` things
 */
export function readKept(value: unknown): KeptThing[] {
  if (!Array.isArray(value)) return []
  const out: KeptThing[] = []
  for (const raw of value) {
    if (!isObject(raw) || out.length === KEPT_MAX) continue
    const id = oneLine(raw.id, 80)
    const name = oneLine(raw.name, KEPT_NAME_MAX)
    const content = keptContent(raw)
    if (!id || !name || 'error' in content || out.some((thing) => thing.id === id)) continue
    const chatId = oneLine(raw.chatId, 80)
    out.push({ id, name, at: Number.isFinite(raw.at) ? Number(raw.at) : 0, ...(chatId ? { chatId } : {}), ...content })
  }
  return out
}
