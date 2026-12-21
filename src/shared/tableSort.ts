/**
 * Sorting and filtering the tables of answers. A model writes «1.200,50 €», «$99», «7,5%» or «3/11/26»:
 * sorted as text they would come out in the wrong order, so a cell that reads as a number or a date is
 * compared as one. Words follow the order a person reads (accents and capitals do not count).
 */

const COLLATOR = new Intl.Collator('it', { numeric: true, sensitivity: 'base' })

/** A whole cell that is a number, with an optional sign, currency, percent or unit of money. */
const NUMBER = /^([-+−]?)\s*(?:[€$£]\s*)?(\d[\d.,' ]*)\s*(?:%|€|\$|£|eur|euro)?$/i

/** A whole cell that is a date: 12/11/2026, 3.11.26, 3-11-26, or 2026-10-28. */
const DAY_FIRST = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/
const YEAR_FIRST = /^(\d{4})-(\d{1,2})-(\d{1,2})$/

/**
 * Reads the digits of a number written the Italian or the English way.
 *
 * @param digits - the digits with their separators
 * @param dollar - the cell has a dollar: a lone comma is then a thousands separator, a lone dot a decimal point
 * @returns the value, or NaN
 */
function numberValue(digits: string, dollar: boolean): number {
  const plain = digits.replace(/[' ]/g, '')
  const comma = plain.lastIndexOf(',')
  const dot = plain.lastIndexOf('.')
  let normal: string
  if (comma >= 0 && dot >= 0) {
    // Both: the last one is the decimal separator.
    normal = comma > dot ? plain.replace(/\./g, '').replace(',', '.') : plain.replace(/,/g, '')
  } else if (comma >= 0) {
    const thousands = dollar || /^\d{1,3}(,\d{3}){2,}$/.test(plain)
    normal = thousands ? plain.replace(/,/g, '') : plain.replace(',', '.')
  } else if (dot >= 0) {
    // «1.200» and «3.000» are Italian thousands; with a dollar the dot is a decimal point.
    const thousands = !dollar && /^\d{1,3}(\.\d{3})+$/.test(plain)
    normal = thousands ? plain.replace(/\./g, '') : plain
  } else normal = plain
  return /^\d+(\.\d+)?$/.test(normal) ? Number(normal) : NaN
}

/**
 * The day a cell holds.
 *
 * @param text - the text of the cell
 * @returns the day in milliseconds, or null when it is not a day of the calendar
 * @example cellDate('3/11/26') // Date.UTC(2026, 10, 3)
 */
export function cellDate(text: string): number | null {
  const cell = text.trim()
  const ymd = YEAR_FIRST.exec(cell)
  const dmy = DAY_FIRST.exec(cell)
  if (!ymd && !dmy) return null
  const [year, month, day] = (ymd ? ymd.slice(1, 4) : dmy!.slice(1, 4).reverse()).map(Number)
  const date = new Date(Date.UTC(!ymd && dmy![3].length === 2 ? 2000 + year : year, month - 1, day))
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date.getTime() : null
}

/**
 * What a cell is worth for sorting.
 *
 * @param text - the text of the cell
 * @returns a number or a date (as milliseconds) with its kind, or the text
 */
function sortValue(text: string): { kind: 'number' | 'date' | 'text'; value: number } {
  const cell = text.trim()
  const date = cellDate(cell)
  if (date !== null) return { kind: 'date', value: date }
  const number = cellNumber(cell)
  return number === null ? { kind: 'text', value: 0 } : { kind: 'number', value: number }
}

/**
 * The number a cell holds, written the Italian or the English way, with money or a percent sign.
 *
 * @param text - the text of the cell
 * @returns the number, or null when the cell is not one
 * @example cellNumber('1.200,50 €') // 1200.5
 */
export function cellNumber(text: string): number | null {
  const cell = text.trim()
  const number = NUMBER.exec(cell)
  const value = number ? numberValue(number[2], cell.includes('$')) : NaN
  if (!number || Number.isNaN(value)) return null
  return number[1] ? -value : value
}

/**
 * Compares two cells of the same column: empty ones last, then numbers and dates by value, then words.
 *
 * @param a - the text of one cell
 * @param b - the text of the other
 * @returns negative when a comes first, positive when b does, 0 when equal
 * @example ['120,00 €', '18,90 €'].sort(compareCells) // ['18,90 €', '120,00 €']
 */
export function compareCells(a: string, b: string): number {
  const emptyA = !a.trim()
  const emptyB = !b.trim()
  if (emptyA || emptyB) return Number(emptyA) - Number(emptyB)
  const left = sortValue(a)
  const right = sortValue(b)
  if (left.kind !== 'text' && left.kind === right.kind) return left.value - right.value
  // A number before a word, so a column with a stray note still lists its figures in order.
  if (left.kind !== right.kind && (left.kind === 'text' || right.kind === 'text')) return left.kind === 'text' ? 1 : -1
  return COLLATOR.compare(a, b)
}

/**
 * Text without accents or capitals, for the filter.
 *
 * @param text - any text
 * @returns the same letters, plain
 */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/**
 * Whether a row is kept by the filter: every word of the filter is somewhere in the row.
 *
 * @param cells - the texts of the row
 * @param query - what was typed in the filter
 * @returns true when it is kept, and always for an empty filter
 */
export function rowMatches(cells: string[], query: string): boolean {
  const row = plain(cells.join(' '))
  return plain(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => row.includes(word))
}
