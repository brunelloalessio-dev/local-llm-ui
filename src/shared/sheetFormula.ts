/**
 * Formulas of the sheet opened from a table: =SOMMA(C2:C7), =C2*1,22, =SE(C2>50;"caro";"ok"). Nothing is ever run
 * as code: `sheetParse.ts` reads the formula into a tree, and only its own functions and signs are computed.
 * Row 1 is the heading, as when the table is pasted in Excel.
 */
import { criterionParts } from './sheetCriterion'
import { DATE_UNITS, englishName, FUNCTIONS, type SheetReader } from './sheetFunctions'
import { parseFormula, type FormulaNode } from './sheetParse'
import {
  dateText,
  Failure,
  numberValue,
  operate,
  plainValue,
  serialDate,
  toNumber,
  type FormulaError,
  type SheetValue
} from './sheetValue'

/** What a cell shows: its text, a number or a day, true or false, or why its formula cannot be computed. */
export type CellResult =
  { text: string } | { number: number; date?: true } | { truth: boolean } | { error: FormulaError }

/** What is known of each cell already computed: its value, or why it has none. */
type Known = Map<string, SheetValue | Failure>

/** The sheet being computed and the cells already on the way, to catch a formula that reads itself. */
type Context = { grid: string[][]; seen: Set<string>; known: Known }

// Results already computed for one state of the sheet: a cell read by many others, or a chain of cells each
// reading the one above twice, is computed once. An edit makes a new grid, and so a new memory.
const memory = new WeakMap<string[][], Known>()

/**
 * The value of one cell, computing it first when it is a formula.
 *
 * @param context - the sheet and the cells being computed
 * @param row - row index from 0
 * @param column - column index from 0
 * @returns the value
 */
function valueAt(context: Context, row: number, column: number): SheetValue {
  if (row < 0 || column < 0 || row >= context.grid.length || column >= context.grid[row].length)
    throw new Failure('ref')
  const key = `${row}:${column}`
  const known = context.known.get(key)
  if (known instanceof Failure) throw known
  if (known !== undefined) return known
  const raw = (context.grid[row][column] ?? '').trim()
  if (context.seen.has(key)) throw new Failure('cycle')
  context.seen.add(key)
  try {
    const value = raw.startsWith('=') ? evaluate(context, parseFormula(raw)) : plainValue(raw)
    context.known.set(key, value)
    return value
  } catch (error) {
    if (error instanceof Failure) context.known.set(key, error)
    throw error
  } finally {
    context.seen.delete(key)
  }
}

/** The corners of a range or of a cell, first the top left one; null for anything else. */
function cornersOf(node: FormulaNode) {
  if (node.kind !== 'range' && node.kind !== 'cell') return null
  const [from, to] = node.kind === 'range' ? [node.from, node.to] : [node.at, node.at]
  return {
    top: Math.min(from.row, to.row),
    left: Math.min(from.column, to.column),
    rows: Math.abs(from.row - to.row) + 1,
    columns: Math.abs(from.column - to.column) + 1
  }
}

/** The English name of a function that is called. @throws when there is none, or with too few or too many arguments */
function calledName(node: Extract<FormulaNode, { kind: 'call' }>): string {
  const name = englishName(node.name)
  if (node.args.length < FUNCTIONS[name].from || node.args.length > FUNCTIONS[name].to) throw new Failure('value')
  return name
}

/** What the functions can ask of the sheet. */
function readerOf(context: Context): SheetReader {
  /** The values of a block of cells. */
  const block = (at: { top: number; left: number }, size: { rows: number; columns: number }, outside: boolean) => {
    // ! «A1:A9999999» must not be walked to the end: past the sheet it is an error at once.
    if (!outside && at.top + size.rows > context.grid.length) throw new Failure('ref')
    return Array.from({ length: size.rows }, (_, row) =>
      Array.from({ length: size.columns }, (_cell, column) => {
        const [r, c] = [at.top + row, at.left + column]
        return outside && context.grid[r]?.[c] === undefined ? null : valueAt(context, r, c)
      })
    )
  }
  return {
    value: (node) => evaluate(context, node),
    cells: (node) => {
      const at = cornersOf(node)
      return at && block(at, at, false)
    },
    cellsLike: (node, shape) => {
      const at = cornersOf(node)
      return at && block(at, { rows: shape.length, columns: shape[0].length }, true)
    }
  }
}

/** The value of a piece of a formula. */
function evaluate(context: Context, node: FormulaNode): SheetValue {
  switch (node.kind) {
    case 'number':
      return { number: node.number }
    case 'text':
      return { text: node.text }
    case 'truth':
      return { truth: node.truth }
    case 'cell':
      return valueAt(context, node.at.row, node.at.column)
    case 'group':
      return evaluate(context, node.of)
    case 'percent':
      return numberValue(toNumber(evaluate(context, node.of)) / 100)
    case 'sign': {
      const value = toNumber(evaluate(context, node.of))
      return numberValue(node.sign === '-' ? -value : value)
    }
    case 'pair':
      return operate(node.sign, evaluate(context, node.left), evaluate(context, node.right))
    case 'call': {
      return FUNCTIONS[calledName(node)].run(node.args, readerOf(context))
    }
    // A range alone is many values, where one is needed.
    case 'range':
      throw new Failure('value')
  }
}

/**
 * What a cell of the sheet shows.
 *
 * @param grid - the cells as written, row 1 (index 0) being the heading
 * @param row - row index from 0
 * @param column - column index from 0
 * @returns its text, what its formula gives, or why the formula fails
 * @example cellResult([['Importo'], ['2'], ['=SOMMA(A2:A2)']], 2, 0) // { number: 2 }
 */
export function cellResult(grid: string[][], row: number, column: number): CellResult {
  const raw = grid[row]?.[column] ?? ''
  if (!raw.trim().startsWith('=')) return { text: raw }
  try {
    let known = memory.get(grid)
    if (!known) {
      known = new Map()
      memory.set(grid, known)
    }
    // A formula that only names an empty cell shows 0, as in a spreadsheet.
    return valueAt({ grid, seen: new Set(), known }, row, column) ?? { number: 0 }
  } catch (error) {
    if (error instanceof Failure) return { error: error.kind }
    // A chain deeper than the stack, which the limits of a sheet should never let through: still not a crash.
    if (error instanceof RangeError) return { error: 'cycle' }
    throw error
  }
}

/** The words a cell is shown with: true and false, and the errors, in the language of the screen. */
export type SheetWords = { truths: { yes: string; no: string }; errors: Record<FormulaError, string> }

/**
 * A result as a person reads it.
 *
 * @param result - what the cell gives
 * @param language - `it` or `en`
 * @param words - true, false and the errors in that language
 * @returns the text to show or to copy
 */
export function shownCell(result: CellResult, language: string, words: SheetWords): string {
  if ('text' in result) return result.text
  if ('error' in result) return words.errors[result.error]
  if ('truth' in result) return result.truth ? words.truths.yes : words.truths.no
  return result.date
    ? dateText(result.number, language)
    : result.number.toLocaleString(language, { maximumFractionDigits: 10 })
}

const quoted = (text: string): string => `"${text.replace(/"/g, '""')}"`

/**
 * A criterion as a file stores it. ! A spreadsheet reads «>18,90» in the language of whoever opens the file: joined
 * to a number instead, it means the same everywhere.
 */
function storedCriterion(text: string): string {
  const { sign, value } = criterionParts(text)
  if (!value || !('number' in value)) return quoted(text)
  const { year, month, day } = serialDate(value.number)
  const number = value.date ? `DATE(${year},${month},${day})` : String(value.number)
  return sign === '=' ? number : `${quoted(sign)}&${number}`
}

/** A piece of a formula as an .xlsx file stores it. */
function stored(node: FormulaNode): string {
  switch (node.kind) {
    case 'number':
      return String(node.number)
    case 'text':
      return quoted(node.text)
    case 'truth':
      return node.truth ? 'TRUE' : 'FALSE'
    case 'cell':
      return node.at.written
    case 'range':
      return `${node.from.written}:${node.to.written}`
    case 'group':
      return `(${stored(node.of)})`
    case 'percent':
      return `${stored(node.of)}%`
    case 'sign':
      return `${node.sign}${stored(node.of)}`
    case 'pair':
      return `${stored(node.left)}${node.sign}${stored(node.right)}`
    case 'call': {
      const name = calledName(node)
      const args = node.args.map((arg, index) => {
        if (arg.kind !== 'text') return stored(arg)
        if (index === 1 && (name === 'SUMIF' || name === 'COUNTIF')) return storedCriterion(arg.text)
        if (index === 2 && name === 'DATEDIF') return quoted(DATE_UNITS[arg.text.trim().toLowerCase()] ?? arg.text)
        return stored(arg)
      })
      // Excel wants the digits always, and finds the file broken without them.
      if (name === 'ROUND' && args.length === 1) args.push('0')
      // DAYS came after the format was fixed: files carry it with this mark, or Excel does not know it.
      return `${name === 'DAYS' ? '_xlfn.' : ''}${name}(${args.join(',')})`
    }
  }
}

/**
 * A formula as an .xlsx file stores it: English names, «,» between arguments and «.» for decimals.
 *
 * @param formula - the text of the cell, starting with «=»
 * @returns the formula without «=», for the `<f>` of the cell
 * @throws when Fioca cannot read it: a file that carried it would need a repair
 * @example excelFormula('=ARROTONDA(C2*1,22;1)') // 'ROUND(C2*1.22,1)'
 */
export const excelFormula = (formula: string): string => stored(parseFormula(formula.trim()))
