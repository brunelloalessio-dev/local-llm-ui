/**
 * The functions of the sheet, by their Italian and English names, with the answers a spreadsheet gives.
 */
import { criterionTest, sameText } from './sheetCriterion'
import type { FormulaNode } from './sheetParse'
import {
  clean,
  sameKind,
  compareValues,
  Failure,
  isNumber,
  numberValue,
  serialDate,
  toNumber,
  toTruth,
  type SheetValue
} from './sheetValue'

/** What a function can ask of the sheet. */
export type SheetReader = {
  /** The value of an argument. ! Computed only when asked: SE must not touch the way it does not take. */
  value: (node: FormulaNode) => SheetValue
  /** The rows of values of a range, or of a single cell; null when the argument is neither. */
  cells: (node: FormulaNode) => SheetValue[][] | null
  /** The cells from the first of a range on, as many as asked: outside the sheet they are empty. */
  cellsLike: (node: FormulaNode, shape: SheetValue[][]) => SheetValue[][] | null
}

/** A function: how many arguments it takes, from and to, and what it answers. */
type SheetFunction = { from: number; to: number; run: (args: FormulaNode[], sheet: SheetReader) => SheetValue }

/** The numbers among some arguments: texts and empty cells of a range are skipped, as in a spreadsheet. */
const numbersOf = (args: FormulaNode[], sheet: SheetReader): { number: number; date?: true }[] =>
  args.flatMap((arg) => {
    const cells = sheet.cells(arg)
    return cells ? cells.flat().filter(isNumber) : [{ number: toNumber(sheet.value(arg)) }]
  })

/** A function over all the numbers it is given. @param dates - whether days in give a day out */
const overNumbers = (run: (numbers: number[]) => number, dates = false): SheetFunction => ({
  from: 1,
  to: Infinity,
  run: (args, sheet) => {
    const found = numbersOf(args, sheet)
    return numberValue(run(found.map((item) => item.number)), dates && found.length > 0 && found.every((n) => n.date))
  }
})
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

/** The cells of an argument that must be a range or a cell. */
function range(sheet: SheetReader, node: FormulaNode): SheetValue[][] {
  const cells = sheet.cells(node)
  if (!cells) throw new Failure('value')
  return cells
}

const IF: SheetFunction = {
  from: 2,
  to: 3,
  run: ([condition, yes, no], sheet) =>
    toTruth(sheet.value(condition)) ? sheet.value(yes) : no ? sheet.value(no) : { truth: false }
}

const SUMIF: SheetFunction = {
  from: 2,
  to: 3,
  run: ([where, criterion, what], sheet) => {
    const looked = range(sheet, where)
    const summed = what ? sheet.cellsLike(what, looked) : looked
    if (!summed) throw new Failure('value')
    const test = criterionTest(sheet.value(criterion))
    const taken = looked.flatMap((cells, row) =>
      cells.flatMap((cell, column) => (test(cell) ? [summed[row][column]] : []))
    )
    return numberValue(sum(taken.filter(isNumber).map((item) => item.number)))
  }
}

const COUNTIF: SheetFunction = {
  from: 2,
  to: 2,
  run: ([where, criterion], sheet) =>
    numberValue(
      range(sheet, where)
        .flat()
        .filter(criterionTest(sheet.value(criterion))).length
    )
}

/**
 * The row of a table in order whose first cell is the nearest not above the value. Empty rows, and those whose first
 * cell is of another kind, are skipped. ! Out of order: no answer.
 */
function nearestRow(rows: SheetValue[][], wanted: SheetValue): SheetValue[] | undefined {
  const table = rows.filter(([first]) => first !== null && sameKind(first, wanted))
  const sorted = table.every((row, index) => index === 0 || compareValues(table[index - 1][0], row[0]) <= 0)
  return sorted ? table.filter((row) => compareValues(row[0], wanted) <= 0).at(-1) : undefined
}

const VLOOKUP: SheetFunction = {
  from: 3,
  to: 4,
  run: ([what, where, which, near], sheet) => {
    const wanted = sheet.value(what)
    const table = range(sheet, where)
    const column = Math.floor(toNumber(sheet.value(which))) - 1
    if (column < 0) throw new Failure('value')
    if (column >= table[0].length) throw new Failure('ref')
    const row =
      !near || toTruth(sheet.value(near))
        ? nearestRow(table, wanted)
        : table.find((cells) => sameText(cells[0], wanted))
    if (!row) throw new Failure('missing')
    return row[column] ?? { number: 0 }
  }
}

const ROUND: SheetFunction = {
  from: 1,
  to: 2,
  run: ([value, digits], sheet) => {
    const places = digits ? Math.min(Math.max(Math.trunc(toNumber(sheet.value(digits))), -10), 10) : 0
    const number = toNumber(sheet.value(value))
    // Halves go away from zero. Moving the point as text keeps 1.005 from becoming 1.00499…
    const moved = Number(`${clean(Math.abs(number))}e${places}`)
    const rounded = Number(`${Math.round(Number.isFinite(moved) ? moved : 0)}e${-places}`)
    return numberValue(Math.sign(number) * rounded)
  }
}

const TODAY: SheetFunction = {
  from: 0,
  to: 0,
  run: () => {
    const now = new Date()
    return numberValue(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000 + 25_569, true)
  }
}

const DAYS: SheetFunction = {
  from: 2,
  to: 2,
  run: ([end, start], sheet) =>
    numberValue(Math.trunc(toNumber(sheet.value(end))) - Math.trunc(toNumber(sheet.value(start))))
}

/** The units of DATA.DIFF, with the Italian letters for years and days. */
export const DATE_UNITS: Record<string, string> = { y: 'Y', a: 'Y', m: 'M', d: 'D', g: 'D' }

const DATEDIF: SheetFunction = {
  from: 3,
  to: 3,
  run: ([from, to, unit], sheet) => {
    const [start, end] = [from, to].map((node) => Math.trunc(toNumber(sheet.value(node))))
    const written = sheet.value(unit)
    const wanted = written && 'text' in written ? DATE_UNITS[written.text.trim().toLowerCase()] : undefined
    if (!wanted || start > end || start < 0) throw new Failure('value')
    if (wanted === 'D') return numberValue(end - start)
    const [first, last] = [serialDate(start), serialDate(end)]
    const months = (last.year - first.year) * 12 + last.month - first.month - Number(last.day < first.day)
    return numberValue(wanted === 'M' ? months : Math.floor(months / 12))
  }
}

/** The functions by English name, which is the one a file stores. */
export const FUNCTIONS: Record<string, SheetFunction> = {
  SUM: overNumbers(sum),
  // Of no numbers it has no value: a division by nothing, refused like the others.
  AVERAGE: overNumbers((values) => sum(values) / values.length, true),
  MIN: overNumbers((values) => (values.length ? Math.min(...values) : 0), true),
  MAX: overNumbers((values) => (values.length ? Math.max(...values) : 0), true),
  COUNT: overNumbers((values) => values.length),
  ROUND,
  IF,
  SUMIF,
  COUNTIF,
  VLOOKUP,
  TODAY,
  DAYS,
  DATEDIF
}

/** The English name of the Italian ones. */
const ITALIAN: Record<string, string> = {
  SOMMA: 'SUM',
  MEDIA: 'AVERAGE',
  CONTA: 'COUNT',
  'CONTA.NUMERI': 'COUNT',
  ARROTONDA: 'ROUND',
  SE: 'IF',
  'SOMMA.SE': 'SUMIF',
  'CONTA.SE': 'COUNTIF',
  'CERCA.VERT': 'VLOOKUP',
  OGGI: 'TODAY',
  GIORNI: 'DAYS',
  'DATA.DIFF': 'DATEDIF'
}

/**
 * The English name of a function.
 *
 * @param name - in capitals, in Italian or in English
 * @returns it
 * @throws when there is no such function
 */
export function englishName(name: string): string {
  const english = ITALIAN[name] ?? name
  if (!Object.hasOwn(FUNCTIONS, english)) throw new Failure('name')
  return english
}
