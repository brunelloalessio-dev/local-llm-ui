import type { Expenses, ExpenseRow } from '../expenses'
import { SHEET_NAME_MAX } from '../limits'
import { dateSerial } from '../sheetValue'
import { cellDate } from '../tableSort'
import { AMOUNT_STYLE, DATE_STYLE, letter, textCell, workbookBytes } from './workbook'

/** The characters a sheet name may not hold. */
const SHEET_FORBIDDEN = /[\\/?*[\]:]/g

/**
 * A name a spreadsheet accepts for a sheet: no `\ / ? * [ ] :`, at most 31 characters, never one already used.
 *
 * @param wanted - the category the sheet is for
 * @param taken - the names already given
 * @returns the name to use
 * @example sheetName('Mutuo/casa', []) // 'Mutuo casa'
 */
export function sheetName(wanted: string, taken: string[]): string {
  // Excel refuses a name that starts or ends with an apostrophe and the reserved name «History».
  const cleaned = wanted
    .replace(SHEET_FORBIDDEN, ' ')
    .replace(/^['\s]+|['\s]+$/g, '')
    .slice(0, SHEET_NAME_MAX)
  const base = !cleaned || cleaned.toLowerCase() === 'history' ? 'Altro' : cleaned
  const used = new Set(taken.map((name) => name.toLowerCase()))
  let name = base
  for (let n = 2; used.has(name.toLowerCase()); n += 1) {
    const tail = ` ${n}`
    name = base.slice(0, SHEET_NAME_MAX - tail.length) + tail
  }
  return name
}

/** A cell with an amount in euros, shown with two decimals (built-in format 4). */
const amountCell = (at: string, cents: number): string => `<c r="${at}" s="${AMOUNT_STYLE}"><v>${cents / 100}</v></c>`

/** The first year whose days a spreadsheet can hold. */
const FIRST_YEAR = 1900

/**
 * A cell with the day of an expense: a real date when it is one, so the rows can be sorted by it. ! The model writes
 * it: a day that does not exist («2026-02-30», «0000-00-00») stays as written.
 */
function dayCell(at: string, day: string): string {
  const [, year, month, date] = (/^(\d{4})-(\d{2})-(\d{2})$/.exec(day) ?? []).map(Number)
  if (cellDate(day) === null || !(year >= FIRST_YEAR)) return textCell(at, day)
  return `<c r="${at}" s="${DATE_STYLE}"><v>${dateSerial(year, month, date)}</v></c>`
}

/**
 * One sheet: a header, the rows and, when asked, a total line.
 *
 * @param rows - the expenses to list
 * @param totalLabel - when given, a last line with this word and the sum
 * @returns the XML of the sheet
 */
function sheetXml(rows: ExpenseRow[], totalLabel?: string): string {
  const lines: string[][] = [['Data', 'Voce', 'Categoria', 'Importo']]
  const cellsOf = (row: ExpenseRow, line: number): string =>
    dayCell(`A${line}`, row.date) +
    textCell(`B${line}`, row.what) +
    textCell(`C${line}`, row.category) +
    amountCell(`D${line}`, row.cents)
  const body = rows.map((row, index) => `<row r="${index + 2}">${cellsOf(row, index + 2)}</row>`)
  const head = `<row r="1">${lines[0].map((word, index) => textCell(`${letter(index)}1`, word)).join('')}</row>`
  if (totalLabel !== undefined) {
    const line = rows.length + 2
    const sum = rows.reduce((total, row) => total + row.cents, 0)
    body.push(`<row r="${line}">${textCell(`C${line}`, totalLabel)}${amountCell(`D${line}`, sum)}</row>`)
  }
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="3" width="30" customWidth="1"/><col min="4" max="4" width="14" customWidth="1"/></cols><sheetData>${head}${body.join('')}</sheetData></worksheet>`
  )
}

/**
 * The expenses as an .xlsx workbook: the sheet «Tutte» with every row, then one sheet per category with
 * its rows and the total. Amounts are numbers, so the spreadsheet can add them up again. Written by hand
 * so that no spreadsheet library travels with the page.
 *
 * @param table - the expenses, as drawn on screen
 * @returns the bytes of the file
 */
export function expensesWorkbook(table: Expenses): Uint8Array {
  const names = ['Tutte']
  const sheets: string[] = [sheetXml(table.rows)]
  for (const total of table.totals) {
    const name = sheetName(total.category, names)
    names.push(name)
    sheets.push(
      sheetXml(
        table.rows.filter((row) => row.category === total.category),
        'Totale'
      )
    )
  }
  return workbookBytes(names.map((name, i): [string, string] => [name, sheets[i]]))
}
