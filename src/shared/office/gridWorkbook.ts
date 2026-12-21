import { cellResult, excelFormula } from '../sheetFormula'
import { isPercent } from '../sheetNumber'
import { plainValue, type FormulaError } from '../sheetValue'
import { sheetName } from './expensesWorkbook'
import { DATE_STYLE, letter, PERCENT_STYLE, textCell, workbookBytes, xml } from './workbook'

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
    return `<c r="${at}"${result.date ? ` s="${DATE_STYLE}"` : ''}>${formula}<v>${result.number}</v></c>`
  }
  const value = plainValue(raw)
  if (!value || !('number' in value)) return textCell(at, raw)
  const style = value.date ? DATE_STYLE : isPercent(raw) ? PERCENT_STYLE : 0
  return `<c r="${at}"${style ? ` s="${style}"` : ''}><v>${value.number}</v></c>`
}

/**
 * The sheet opened from a table as an .xlsx workbook of one sheet, formulas included, so the spreadsheet
 * computes them again.
 *
 * @param name - the name of the sheet
 * @param grid - the cells as written, row 1 being the heading
 * @returns the bytes of the file
 */
export function gridWorkbook(name: string, grid: string[][]): Uint8Array {
  const rows = grid.map(
    (cells, row) => `<row r="${row + 1}">${cells.map((_, column) => cellXml(grid, row, column)).join('')}</row>`
  )
  const sheet =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.join('')}</sheetData></worksheet>`
  return workbookBytes([[sheetName(name, []), sheet]])
}
