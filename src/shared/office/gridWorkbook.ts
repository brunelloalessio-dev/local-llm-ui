import { cellResult, excelFormula } from '../sheetFormula'
import { columnIndex } from '../sheetParse'
import { isPercent } from '../sheetNumber'
import { plainValue, type FormulaError } from '../sheetValue'
import { sheetName } from './expensesWorkbook'
import { AMBER_STYLES, AMOUNT_STYLE, DATE_STYLE, letter, PERCENT_STYLE, textCell, workbookBytes, xml } from './workbook'

/** The errors as a file stores them. */
const STORED_ERRORS: Record<FormulaError, string> = {
  ref: '#REF!',
  value: '#VALUE!',
  name: '#NAME?',
  missing: '#N/A',
  cycle: '#REF!'
}

/** A formula as the file stores it, or null when Fioca cannot read it. */
function storedFormula(raw: string): string | null {
  try {
    return excelFormula(raw)
  } catch {
    return null
  }
}

/**
 * Whether a formula reads a percentage written in a cell. The result is a plain number for Fioca, but a program that
 * finds no format on it takes the one of the percentage: Numbers showed 154 as 15400%.
 *
 * @param grid - the whole sheet
 * @param written - the formula as the file stores it
 * @returns true when one of its cells is a percentage, `$B$1` included
 */
const readsPercent = (grid: string[][], written: string): boolean =>
  [...written.replace(/"[^"]*"/g, '').matchAll(/(?<![\w$])\$?([A-Z]{1,3})\$?(\d+)\b/gi)].some(([, column, row]) =>
    isPercent(grid[Number(row) - 1]?.[columnIndex(column)] ?? '')
  )

/**
 * One cell of the sheet as XML: a formula Fioca can compute keeps its formula and its value, a number or a
 * day is one, anything else is inline text (never read as a formula, whatever it starts with).
 *
 * @param grid - the whole sheet, for the formulas
 * @param row - row index from 0
 * @param column - column index from 0
 * @returns the `<c>` element, or nothing for an empty cell
 */
function cellXml(grid: string[][], row: number, column: number): string {
  const raw = grid[row][column] ?? ''
  const at = `${letter(column)}${row + 1}`
  if (!raw.trim()) return ''
  if (raw.trim().startsWith('=')) {
    const result = cellResult(grid, row, column)
    const written = storedFormula(raw)
    // A cell that reads itself would open with a warning.
    if (written === null || ('error' in result && result.error === 'cycle')) return textCell(at, raw)
    const formula = `<f>${xml(written)}</f>`
    // No answer now, such as a division by a cell still empty: the spreadsheet computes it again when it changes.
    if ('error' in result) return `<c r="${at}" t="e">${formula}<v>${STORED_ERRORS[result.error]}</v></c>`
    if ('text' in result) return `<c r="${at}" t="str">${formula}<v>${xml(result.text)}</v></c>`
    if ('truth' in result) return `<c r="${at}" t="b">${formula}<v>${Number(result.truth)}</v></c>`
    const style = result.date ? DATE_STYLE : readsPercent(grid, written) ? AMOUNT_STYLE : 0
    return `<c r="${at}"${style ? ` s="${style}"` : ''}>${formula}<v>${result.number}</v></c>`
  }
  const value = plainValue(raw)
  if (!value || !('number' in value)) return textCell(at, raw)
  const style = value.date ? DATE_STYLE : isPercent(raw) ? PERCENT_STYLE : 0
  return `<c r="${at}"${style ? ` s="${style}"` : ''}><v>${value.number}</v></c>`
}

/**
 * A cell put on amber, whatever its style: it was read badly on a photo and is still to check.
 *
 * @param cell - its `<c>` element, or nothing when it is empty
 * @param at - its name, such as `B3`
 * @returns the element
 */
const onAmber = (cell: string, at: string): string =>
  cell
    ? cell.replace(
        /^<c r="[A-Z]+\d+"(?: s="(\d)")?/,
        (_, style) => `<c r="${at}" s="${Number(style ?? 0) + AMBER_STYLES}"`
      )
    : `<c r="${at}" s="${AMBER_STYLES}"/>`

/** The characters of a day: 25/12/2026. */
const DAY_CHARS = 10
/** The narrowest and widest a column is made, in characters. */
const COLUMN_CHARS = { least: 9, most: 40 }

/**
 * The width of every column, from the longest thing in it. ! Without it a day does not fit: Excel shows «########».
 *
 * @param grid - the cells as written
 * @returns the `<cols>` element
 */
function columnsXml(grid: string[][]): string {
  const count = Math.max(0, ...grid.map((cells) => cells.length))
  const widths = Array.from({ length: count }, (_, column) => {
    const longest = Math.max(
      ...grid.map((cells, row) => {
        const raw = (cells[column] ?? '').trim()
        if (!raw.startsWith('=')) return raw.length
        const result = cellResult(grid, row, column)
        if ('text' in result) return result.text.length
        if (!('number' in result)) return 0
        if (result.date) return DAY_CHARS
        // With two decimals and the thousands apart, as `AMOUNT_STYLE` shows it.
        const amount = readsPercent(grid, storedFormula(raw) ?? '')
        return amount
          ? result.number.toLocaleString('it-IT', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            }).length
          : String(result.number).length
      })
    )
    return Math.min(COLUMN_CHARS.most, Math.max(COLUMN_CHARS.least, longest + 2))
  })
  if (!widths.length) return ''
  const cols = widths.map((width, at) => `<col min="${at + 1}" max="${at + 1}" width="${width}" customWidth="1"/>`)
  return `<cols>${cols.join('')}</cols>`
}

/**
 * The sheet opened from a table as an .xlsx workbook of one sheet, formulas included, so the spreadsheet
 * computes them again.
 *
 * @param name - the name of the sheet
 * @param grid - the cells as written, row 1 being the heading
 * @param marks - a sheet as big, with something written where a cell is still to check
 * @returns the bytes of the file
 */
export function gridWorkbook(name: string, grid: string[][], marks?: string[][]): Uint8Array {
  const rows = grid.map(
    (cells, row) =>
      `<row r="${row + 1}">${cells.map((_, column) => (marks?.[row]?.[column] ? onAmber(cellXml(grid, row, column), `${letter(column)}${row + 1}`) : cellXml(grid, row, column))).join('')}</row>`
  )
  const sheet =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${columnsXml(grid)}<sheetData>${rows.join('')}</sheetData></worksheet>`
  return workbookBytes([[sheetName(name, []), sheet]])
}
