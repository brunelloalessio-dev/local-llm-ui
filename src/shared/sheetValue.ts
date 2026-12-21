/**
 * What the cells of a sheet are worth: numbers, dates (counted in days, as spreadsheets do), texts and true or false.
 */
import { sheetNumber } from './sheetNumber'
import { cellDate } from './tableSort'

/** Why a formula has no value: a cell outside the sheet, a wrong kind of value, an unknown name, a loop, nothing found. */
export type FormulaError = 'ref' | 'value' | 'name' | 'cycle' | 'missing'

/** Thrown inside the computation and turned into a `CellResult` at the end. */
export class Failure extends Error {
  readonly kind: FormulaError
  /** @param kind - why the formula fails */
  constructor(kind: FormulaError) {
    super(kind)
    this.kind = kind
  }
}

/** A value: a number (a date is its number of days), a text, true or false; null for an empty cell. */
export type SheetValue = { number: number; date?: true } | { text: string } | { truth: boolean } | null

const DAY_MS = 86_400_000
/** Days between the day zero of spreadsheets, 30/12/1899, and the one of computers, 1/1/1970. */
const EPOCH_DAYS = 25_569

/**
 * The number of a day in a spreadsheet.
 *
 * @example dateSerial(2026, 1, 1) // 46023
 */
export const dateSerial = (year: number, month: number, day: number): number =>
  Date.UTC(year, month - 1, day) / DAY_MS + EPOCH_DAYS

/** @param serial - a day, as a spreadsheet counts it @returns its year, month and day */
export function serialDate(serial: number): { year: number; month: number; day: number } {
  const date = new Date((Math.floor(serial) - EPOCH_DAYS) * DAY_MS)
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }
}

/**
 * A day as a person reads it.
 *
 * @param serial - the day
 * @param language - `it` or `en`
 * @returns for example «25/12/2026»
 */
export function dateText(serial: number, language: string): string {
  const { year, month, day } = serialDate(serial)
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(language === 'en' ? 'en-GB' : language, {
    timeZone: 'UTC',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

/**
 * What a cell that is not a formula is worth.
 *
 * @param raw - the text of the cell
 * @returns its number, its day, its text, or null when it is empty
 */
export function plainValue(raw: string): SheetValue {
  const text = raw.trim()
  if (!text) return null
  const number = sheetNumber(text)
  if (number !== null) return { number }
  const days = cellDate(text)
  return days === null ? { text } : { number: days / DAY_MS + EPOCH_DAYS, date: true }
}

/** A number without the leftovers of binary sums, or a failure when it is not one. */
export function clean(value: number): number {
  if (!Number.isFinite(value)) throw new Failure('value')
  return Number(value.toPrecision(15))
}

/** The number a value counts for in a sum: an empty cell is 0, true is 1. @throws for a text */
export function toNumber(value: SheetValue): number {
  if (value === null) return 0
  if ('number' in value) return value.number
  if ('truth' in value) return Number(value.truth)
  throw new Failure('value')
}

/** Whether a value counts as «yes». @throws for a text */
export const toTruth = (value: SheetValue): boolean => toNumber(value) !== 0

const isDate = (value: SheetValue): boolean => value !== null && 'date' in value && value.date === true
export const isNumber = (value: SheetValue): value is { number: number; date?: true } =>
  value !== null && 'number' in value

/** Keeps the look of a date on a number that still is one. */
export const numberValue = (number: number, date = false): SheetValue =>
  date ? { number: clean(number), date: true } : { number: clean(number) }

/** Numbers come before texts, and texts before true and false, as in a spreadsheet. */
const rank = (value: SheetValue): number => (value === null || 'number' in value ? 0 : 'text' in value ? 1 : 2)

/** Whether two values are of the same kind: both numbers, both texts, or both true or false. */
export const sameKind = (a: SheetValue, b: SheetValue): boolean => rank(a) === rank(b)

/**
 * Compares two values as a spreadsheet does: capitals do not count, an empty cell is 0 or an empty text.
 *
 * @returns negative when `a` comes first, positive when `b` does, 0 when they are the same
 */
export function compareValues(a: SheetValue, b: SheetValue): number {
  if (a === null && b && 'text' in b) return b.text ? -1 : 0
  if (b === null && a && 'text' in a) return a.text ? 1 : 0
  if (rank(a) !== rank(b)) return rank(a) - rank(b)
  if (a && b && 'text' in a && 'text' in b) {
    const [one, other] = [a.text.toLowerCase(), b.text.toLowerCase()]
    return one === other ? 0 : one.localeCompare(other) || (one < other ? -1 : 1)
  }
  return toNumber(a) - toNumber(b)
}

/**
 * An operation between two values.
 *
 * @param sign - the sign between them
 * @returns the number, or the day when a date moves by some days, or whether the comparison is true
 */
export function operate(sign: string, a: SheetValue, b: SheetValue): SheetValue {
  const compared = { '=': 0, '<>': 0, '<': 0, '>': 0, '<=': 0, '>=': 0 }
  if (sign in compared) {
    const order = compareValues(a, b)
    const truth = {
      '=': order === 0,
      '<>': order !== 0,
      '<': order < 0,
      '>': order > 0,
      '<=': order <= 0,
      '>=': order >= 0
    }[sign as keyof typeof compared]
    return { truth }
  }
  const [x, y] = [toNumber(a), toNumber(b)]
  if (sign === '+') return numberValue(x + y, isDate(a) !== isDate(b))
  if (sign === '-') return numberValue(x - y, isDate(a) && !isDate(b))
  if (sign === '*') return numberValue(x * y)
  if (sign === '/') return numberValue(x / y)
  return numberValue(x ** y)
}
