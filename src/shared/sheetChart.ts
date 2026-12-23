/**
 * A chart drawn from a spreadsheet: the model says which column, grouped by what and how to draw it; the values
 * and the rows behind each bar are read here, from the text of the file. Logic only.
 */
import { CHART_KINDS, type ChartKind } from './chart'
import {
  CHART_NAME_MAX,
  CHART_POINTS_MAX,
  SHEET_CHART_LINE_MAX,
  SHEET_CHART_ROWS_MAX,
  SHEET_CHARTS_MAX,
  SHEET_COLUMN_MAX
} from './limits'
import { sheetResults, type SheetFile, type SheetGroup, type SheetQuestion, type SheetResult } from './sheetSum'
import { isObject, oneLine } from './validate'

/** One bar: its name, its value, how many rows make it and the text of those kept. */
export type SheetChartPoint = { name: string; value: number; rows: number; lines: string[] }

/** A chart of a sheet as saved on the answer. */
export type SheetChart = {
  kind: ChartKind
  column: string
  by: string
  file: string
  /** The name of the sheet, empty for a CSV. */
  sheet: string
  points: SheetChartPoint[]
  /** Rows counted in every value of the column «per», drawn or not. */
  counted: number
  /** Rows left out because the cell held no number. */
  skipped: number
  /** Values of «per» that did not fit in the chart. */
  left?: number
  /** The file was cut: the chart is only of the part read. */
  cut?: true
}

/** A month as the sums name it. */
const MONTH = /^\d{4}-\d{2}$/

/**
 * The values to draw: months in order and the latest ones, anything else the largest, in the order of the sheet.
 *
 * @param groups - every group with a number
 * @returns the groups that fit
 */
function drawn(groups: (SheetGroup & { value: number })[]): (SheetGroup & { value: number })[] {
  if (groups.every((group) => MONTH.test(group.name)))
    return [...groups].sort((a, b) => a.name.localeCompare(b.name)).slice(-CHART_POINTS_MAX)
  if (groups.length <= CHART_POINTS_MAX) return groups
  const largest = new Set([...groups].sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, CHART_POINTS_MAX))
  return groups.filter((group) => largest.has(group))
}

/**
 * How many rows each bar keeps, so that all together stay within the limit: the short ones keep all of theirs
 * and leave their room to the long ones.
 *
 * @param sizes - the rows of each bar
 * @returns how many to keep of each, in the same order
 */
function shares(sizes: number[]): number[] {
  const kept = sizes.map(() => 0)
  let room = SHEET_CHART_ROWS_MAX
  const order = sizes.map((size, index) => ({ size, index })).sort((a, b) => a.size - b.size)
  for (const [done, { size, index }] of order.entries()) {
    kept[index] = Math.min(size, Math.floor(room / (order.length - done)))
    room -= kept[index]
  }
  return kept
}

/** The chart of one result, or nothing when no group has a number. */
function chartOf(result: SheetResult, question: SheetQuestion, kind: ChartKind): SheetChart | null {
  const numbers = (result.groups ?? []).filter((group): group is SheetGroup & { value: number } => group.value !== null)
  if (!numbers.length) return null
  const chosen = drawn(numbers)
  const room = shares(chosen.map((group) => group.lines?.length ?? 0))
  const points = chosen.map((group, index) => ({
    name: oneLine(group.name, CHART_NAME_MAX),
    value: group.value,
    rows: group.rows,
    lines: (group.lines ?? []).slice(0, room[index])
  }))
  const left = numbers.length - chosen.length
  return {
    // A ring shows shares of a whole: with a negative or a zero it would lie.
    kind: kind === 'torta' && points.some((point) => point.value <= 0) ? 'barre' : kind,
    column: question.column,
    by: question.by ?? '',
    file: result.file,
    sheet: result.sheet,
    points,
    counted: result.rows,
    skipped: result.skipped,
    ...(left > 0 && { left }),
    ...(result.cut && { cut: true as const })
  }
}

/**
 * The charts of a question on some sheets, one per sheet that has both columns.
 *
 * @param files - the spreadsheets
 * @param question - column, operation, filter and the column to group «per»
 * @param kind - how to draw them
 * @returns at most `SHEET_CHARTS_MAX`, none without «per»
 */
export function sheetChartsOf(files: SheetFile[], question: SheetQuestion, kind: ChartKind): SheetChart[] {
  if (!question.by) return []
  return sheetResults(files, { ...question, keepRows: true })
    .map((result) => chartOf(result, question, kind))
    .filter((chart) => chart !== null)
    .slice(0, SHEET_CHARTS_MAX)
}

/**
 * The chart as a «grafico» block writes it, to copy it or keep it like the others.
 *
 * @param chart - the chart of a sheet
 * @param title - its title, in the language of the screen
 * @returns the JSON of the block
 */
export const sheetChartCode = (chart: SheetChart, title: string): string =>
  JSON.stringify({
    tipo: chart.kind,
    titolo: title,
    dati: chart.points.map((point) => ({ nome: point.name, valore: point.value }))
  })

/** A number of rows: whole and not negative. */
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0

/** A saved bar, or null when something is wrong. */
function pointFrom(value: unknown): SheetChartPoint | null {
  if (!isObject(value) || !Array.isArray(value.lines) || value.lines.length > SHEET_CHART_ROWS_MAX) return null
  const name = oneLine(value.name, CHART_NAME_MAX)
  if (!name || typeof value.value !== 'number' || !Number.isFinite(value.value) || !isCount(value.rows)) return null
  return {
    name,
    value: value.value,
    rows: value.rows,
    lines: value.lines.map((line) => oneLine(line, SHEET_CHART_LINE_MAX))
  }
}

/**
 * Checks a saved chart.
 *
 * @param value - what the file held
 * @returns it, or undefined when something is wrong
 */
export function sheetChartFrom(value: unknown): SheetChart | undefined {
  if (!isObject(value) || !Array.isArray(value.points) || value.points.length > CHART_POINTS_MAX) return undefined
  const kind = CHART_KINDS.find((known) => known === value.kind)
  const points = value.points.map(pointFrom)
  const column = oneLine(value.column, SHEET_COLUMN_MAX)
  if (!kind || !column || !points.length || points.includes(null)) return undefined
  if (!isCount(value.counted) || !isCount(value.skipped)) return undefined
  return {
    kind,
    column,
    by: oneLine(value.by, SHEET_COLUMN_MAX),
    file: oneLine(value.file, 200),
    sheet: oneLine(value.sheet, 200),
    points: points as SheetChartPoint[],
    counted: value.counted,
    skipped: value.skipped,
    ...(isCount(value.left) && value.left > 0 && { left: value.left }),
    ...(value.cut === true && { cut: true as const })
  }
}

/**
 * Checks the charts saved on an answer.
 *
 * @param value - what the file held
 * @returns the good ones, or undefined when none is
 */
export function sheetChartsFrom(value: unknown): SheetChart[] | undefined {
  if (!Array.isArray(value)) return undefined
  const charts = value
    .slice(0, SHEET_CHARTS_MAX)
    .map(sheetChartFrom)
    .filter((chart) => chart !== undefined)
  return charts.length ? charts : undefined
}
