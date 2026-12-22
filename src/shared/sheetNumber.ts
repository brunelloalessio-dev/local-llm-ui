/**
 * The number a cell of the sheet is worth in a formula and in the .xlsx file. It differs from the one a table is
 * sorted by: here «22%» is 0.22, as in a spreadsheet, and a code is not a number.
 */
import { cellNumber } from './tableSort'

/** Digits a spreadsheet keeps exactly: a longer number would lose its last ones. */
const EXACT_DIGITS = 15

/** A number written with a zero in front, such as a postcode or an account: «00123», not «0,5». */
const CODE = /^[+-]?0\d/

/**
 * The value of a cell that is not a formula.
 *
 * @param text - the text of the cell
 * @returns its value, or null for a text, a code or an empty cell
 * @example sheetNumber('22%') // 0.22
 */
export function sheetNumber(text: string): number | null {
  const cell = text.trim()
  if (CODE.test(cell) || cell.replace(/\D/g, '').length > EXACT_DIGITS) return null
  const value = cellNumber(cell)
  if (value === null || !isPercent(cell)) return value
  // Without the rounding, 0.07% would carry the leftovers of the division.
  return Number((value / 100).toPrecision(EXACT_DIGITS))
}

/**
 * Whether a cell is written as a percentage.
 *
 * @param text - the text of the cell
 * @returns true when it ends in «%»
 */
export const isPercent = (text: string): boolean => text.trim().endsWith('%')
