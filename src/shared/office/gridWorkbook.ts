import { cellResult, excelFormula } from '../sheetFormula'
import { isPercent, sheetNumber } from '../sheetNumber'
import { sheetName } from './expensesWorkbook'
import { letter, PERCENT_STYLE, textCell, workbookBytes, xml } from './workbook'

/**
 * One cell of the sheet as XML: a formula Fioca can compute keeps its formula and its value, a number is a
 * number, anything else is inline text (never read as a formula, whatever it starts with).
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
  const result = cellResult(grid, row, column)
  if ('number' in result && raw.trim().startsWith('='))
    return `<c r="${at}"><f>${xml(excelFormula(raw.trim()))}</f><v>${result.number}</v></c>`
  const number = raw.trim().startsWith('=') ? null : sheetNumber(raw)
  if (number === null) return textCell(at, raw)
  return `<c r="${at}"${isPercent(raw) ? ` s="${PERCENT_STYLE}"` : ''}><v>${number}</v></c>`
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
