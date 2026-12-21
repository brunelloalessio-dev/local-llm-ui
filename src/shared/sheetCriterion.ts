/**
 * The criteria of SOMMA.SE and CONTA.SE: «>18,90», «<>auto», «*luce*», or a plain value to find.
 */
import { compareValues, isNumber, plainValue, type SheetValue } from './sheetValue'

/** A comparison written in front of a value. */
const COMPARISON = /^(<=|>=|<>|=|<|>)?([\s\S]*)$/

/**
 * Whether a text has the shape of a pattern, where «*» is any letters and «?» one. Capitals do not count.
 * ! By hand and not with a regular expression: many stars on a long cell would take it forever.
 *
 * @param text - the text
 * @param pattern - the pattern
 * @returns true when all of the text fits
 */
function fits(text: string, pattern: string): boolean {
  const [letters, shape] = [text.toLowerCase(), pattern.toLowerCase()]
  let [at, place] = [0, 0]
  // Where the last star was, and how far its letters reach so far.
  let [star, reached] = [-1, 0]
  while (at < letters.length) {
    if (shape[place] === '*') {
      star = place
      reached = at
      place += 1
    } else if (place < shape.length && (shape[place] === '?' || shape[place] === letters[at])) {
      at += 1
      place += 1
    } else if (star >= 0) {
      // The star takes one letter more, and what follows it is tried again.
      reached += 1
      at = reached
      place = star + 1
    } else return false
  }
  return /^\**$/.test(shape.slice(place))
}

/** Whether a cell is the value looked for; a text may have stars. */
export function sameText(cell: SheetValue, wanted: SheetValue): boolean {
  if (wanted && 'text' in wanted) return cell !== null && 'text' in cell && fits(cell.text, wanted.text)
  return cell !== null && compareValues(cell, wanted) === 0
}

/**
 * Splits a criterion into its comparison and its value.
 *
 * @param text - the criterion as written
 * @returns the sign, «=» when there is none, and the value
 * @example criterionParts('>18,90') // { sign: '>', value: { number: 18.9 } }
 */
export function criterionParts(text: string): { sign: string; value: SheetValue } {
  const [, sign = '=', rest] = COMPARISON.exec(text) ?? []
  return { sign, value: plainValue(rest ?? '') }
}

/**
 * The test a criterion makes on each cell.
 *
 * @param criterion - its value
 * @returns whether a cell passes
 */
export function criterionTest(criterion: SheetValue): (cell: SheetValue) => boolean {
  if (criterion === null || !('text' in criterion)) return (cell) => sameText(cell, criterion ?? { number: 0 })
  const { sign, value } = criterionParts(criterion.text)
  const same = (cell: SheetValue) => (value === null ? cell === null : sameText(cell, value))
  if (sign === '=') return same
  if (sign === '<>') return (cell) => !same(cell)
  return (cell) => {
    // «More than 10» looks at numbers only, and «after M» at texts only.
    if (cell === null || value === null || isNumber(cell) !== isNumber(value)) return false
    const order = compareValues(cell, value)
    return sign === '<' ? order < 0 : sign === '>' ? order > 0 : sign === '<=' ? order <= 0 : order >= 0
  }
}
