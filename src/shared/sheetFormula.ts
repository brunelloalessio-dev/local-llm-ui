/**
 * Formulas of the sheet opened from a table: =SOMMA(C2:C7), =C2*1,22, =ARROTONDA(B2/3;2). Nothing is ever run
 * as code: functions and cells are replaced by numbers, and what is left goes to Fioca's calculator, which
 * knows only numbers and operations. Row 1 is the heading, as when the table is pasted in Excel.
 */
import { calculate } from './calculator'
import { cellNumber } from './tableSort'

/** What a cell shows: its text, a number, or why its formula cannot be computed. */
export type CellResult = { text: string } | { number: number } | { error: FormulaError }

/** Why a formula has no value: a cell outside the sheet, a text where a number goes, an unknown name, a loop. */
export type FormulaError = 'ref' | 'value' | 'name' | 'cycle'

/** Thrown inside the computation and turned into a `CellResult` at the end. */
class Failure extends Error {
  readonly kind: FormulaError
  /** @param kind - why the formula fails */
  constructor(kind: FormulaError) {
    super(kind)
    this.kind = kind
  }
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

/** Functions over a list of numbers, by their Italian and English names. */
const LIST_FUNCTIONS: Record<string, (values: number[]) => number> = {
  SOMMA: sum,
  SUM: sum,
  MEDIA: (values) => (values.length ? sum(values) / values.length : 0),
  AVERAGE: (values) => (values.length ? sum(values) / values.length : 0),
  MIN: (values) => (values.length ? Math.min(...values) : 0),
  MAX: (values) => (values.length ? Math.max(...values) : 0),
  CONTA: (values) => values.length,
  COUNT: (values) => values.length
}

const ROUND = new Set(['ARROTONDA', 'ROUND'])

/** The innermost call of a function: its name and what is between its brackets. */
const CALL = /([A-Za-z]+)\(([^()]*)\)/

/** A cell (A1) or a range (A1:C7); the dollars of fixed references are allowed and ignored. */
const RANGE = /^\s*\$?([A-Za-z]{1,2})\$?(\d+)\s*:\s*\$?([A-Za-z]{1,2})\$?(\d+)\s*$/
const REFERENCE = /\$?\b([A-Za-z]{1,2})\$?(\d+)\b/g

/**
 * The column number of letters such as A, C or AB.
 *
 * @param letters - the column, in any case
 * @returns its index from 0
 */
function columnIndex(letters: string): number {
  return [...letters.toUpperCase()].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1
}

/** The sheet being computed and the cells already on the way, to catch a formula that reads itself. */
type Context = { grid: string[][]; seen: Set<string> }

/**
 * The number in one cell, computing it first when it is a formula.
 *
 * @param context - the sheet and the cells being computed
 * @param row - row index from 0
 * @param column - column index from 0
 * @returns the number, or null for an empty cell or a text
 */
function numberAt(context: Context, row: number, column: number): number | null | 'text' {
  if (row < 0 || column < 0 || row >= context.grid.length) throw new Failure('ref')
  const raw = (context.grid[row][column] ?? '').trim()
  if (!raw) return null
  if (raw.startsWith('=')) {
    const key = `${row}:${column}`
    if (context.seen.has(key)) throw new Failure('cycle')
    context.seen.add(key)
    const value = formulaValue(context, raw)
    context.seen.delete(key)
    return value
  }
  return cellNumber(raw) ?? 'text'
}

/**
 * The numbers of a range, skipping empty cells and texts, as Excel does in a sum.
 *
 * @param context - the sheet
 * @param range - the parts of «A1:C7»
 * @returns the numbers
 */
function rangeNumbers(context: Context, range: RegExpExecArray): number[] {
  const [first, last] = [columnIndex(range[1]), columnIndex(range[3])].sort((a, b) => a - b)
  const [top, bottom] = [Number(range[2]) - 1, Number(range[4]) - 1].sort((a, b) => a - b)
  const numbers: number[] = []
  for (let row = top; row <= bottom; row++)
    for (let column = first; column <= last; column++) {
      const value = numberAt(context, row, column)
      if (typeof value === 'number') numbers.push(value)
    }
  return numbers
}

/**
 * A number written so the calculator reads it back exactly.
 *
 * @param value - any finite number
 * @returns it in brackets, without exponent
 */
const literal = (value: number) => `(${Number.isInteger(value) ? value : Number(value.toPrecision(15))})`

/**
 * Computes plain arithmetic with cells in it, through the calculator.
 *
 * @param context - the sheet
 * @param text - an expression with no function left
 * @returns its value
 */
function arithmetic(context: Context, text: string): number {
  const withCells = text.replace(REFERENCE, (_all, letters: string, row: string) => {
    const value = numberAt(context, Number(row) - 1, columnIndex(letters))
    if (value === 'text') throw new Failure('value')
    return literal(value ?? 0)
  })
  // A decimal comma, as an Italian writes it; the calculator reads only the dot.
  const result = calculate(withCells.replace(/(\d),(\d)/g, '$1.$2'))
  if ('errore' in result) throw new Failure('value')
  return Number(result.risultato)
}

/**
 * Splits the arguments of a function: by «;», or by «,» when no «;» is used and the comma is not a decimal one.
 *
 * @param text - what is between the brackets
 * @returns the arguments
 */
function argumentsOf(text: string): string[] {
  return text.includes(';') ? text.split(';') : text.split(/,(?!\d)|(?<!\d),/)
}

/**
 * The value of a formula: innermost functions first, each replaced by its number, then the arithmetic.
 *
 * @param context - the sheet
 * @param formula - the text of the cell, starting with «=»
 * @returns its value
 */
function formulaValue(context: Context, formula: string): number {
  let text = formula.slice(1)
  for (let call = CALL.exec(text); call; call = CALL.exec(text)) {
    const name = call[1].toUpperCase()
    const parts = argumentsOf(call[2])
    let value: number
    if (ROUND.has(name)) {
      const digits = parts[1] === undefined ? 0 : Math.round(arithmetic(context, parts[1]))
      value = Number(arithmetic(context, parts[0]).toFixed(Math.min(Math.max(digits, 0), 10)))
    } else if (LIST_FUNCTIONS[name]) {
      const numbers = parts.flatMap((part) => {
        const range = RANGE.exec(part)
        return range ? rangeNumbers(context, range) : [arithmetic(context, part)]
      })
      value = LIST_FUNCTIONS[name](numbers)
    } else throw new Failure('name')
    text = text.slice(0, call.index) + literal(value) + text.slice(call.index + call[0].length)
  }
  return arithmetic(context, text)
}

/**
 * What a cell of the sheet shows.
 *
 * @param grid - the cells as written, row 1 (index 0) being the heading
 * @param row - row index from 0
 * @param column - column index from 0
 * @returns its text, the number its formula gives, or why the formula fails
 * @example cellResult([['Importo'], ['2'], ['=SOMMA(A2:A2)']], 2, 0) // { number: 2 }
 */
export function cellResult(grid: string[][], row: number, column: number): CellResult {
  const raw = grid[row]?.[column] ?? ''
  if (!raw.trim().startsWith('=')) return { text: raw }
  try {
    const value = numberAt({ grid, seen: new Set() }, row, column)
    return typeof value === 'number' ? { number: value } : { error: 'value' }
  } catch (error) {
    if (error instanceof Failure) return { error: error.kind }
    throw error
  }
}

/** The English names a spreadsheet file stores, for the Italian ones people write. */
const ENGLISH: Record<string, string> = { SOMMA: 'SUM', MEDIA: 'AVERAGE', CONTA: 'COUNT', ARROTONDA: 'ROUND' }

/**
 * A formula as an .xlsx file stores it: English names, «,» between arguments and «.» for decimals.
 *
 * @param formula - the text of the cell, starting with «=»
 * @returns the formula without «=», for the `<f>` of the cell
 * @example excelFormula('=ARROTONDA(C2*1,22;1)') // 'ROUND(C2*1.22,1)'
 */
export function excelFormula(formula: string): string {
  const named = formula
    .slice(1)
    .replace(/([A-Za-z]+)\(/g, (_all, name: string) => `${ENGLISH[name.toUpperCase()] ?? name.toUpperCase()}(`)
  const decimals = named.replace(/(\d),(\d)/g, '$1.$2')
  return named.includes(';') ? decimals.replace(/;/g, ',') : decimals
}
