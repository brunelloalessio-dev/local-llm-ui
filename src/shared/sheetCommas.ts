/**
 * What each comma of a sheet formula means. People write «1,22» for a decimal and «=SOMMA(A1;2)» in Italian, but
 * also «=SOMMA(A1,2)» the English way: the sheet and the Excel file must read them the same.
 */

/** Functions with an English name only: with them a comma splits the arguments, as in an English spreadsheet. */
const ENGLISH_ONLY = new Set(['SUM', 'AVERAGE', 'COUNT', 'ROUND'])

/** A cell just before a comma: it has no decimals, so the comma can only split. */
const CELL_BEFORE = /(?:^|[^A-Za-z0-9])\$?[A-Za-z]{1,2}\$?\d+\s*$/

/**
 * Whether the arguments of the call opened at a bracket are split by «;», which leaves its commas to the decimals.
 *
 * @param text - the formula
 * @param start - just after the opening bracket
 * @returns true when there is a «;» at that level
 */
function splitsBySemicolon(text: string, start: number): boolean {
  let depth = 0
  for (let at = start; at < text.length; at += 1) {
    if (text[at] === '(') depth += 1
    else if (text[at] === ')' && depth-- === 0) return false
    else if (text[at] === ';' && depth === 0) return true
  }
  return false
}

/**
 * Rewrites a formula with one meaning per sign: «;» between arguments, «.» for decimals.
 *
 * @param formula - the text of the cell, with or without «=»
 * @returns the same formula, its commas gone where their meaning is known
 * @example plainCommas('=SOMMA(A1,2)*1,5') // '=SOMMA(A1;2)*1.5'
 */
export function plainCommas(formula: string): string {
  const calls: { english: boolean; semicolons: boolean }[] = []
  let out = ''
  for (let at = 0; at < formula.length; at += 1) {
    const sign = formula[at]
    if (sign === '(') {
      const name = /[A-Za-z]+$/.exec(formula.slice(0, at))?.[0].toUpperCase() ?? ''
      calls.push({ english: ENGLISH_ONLY.has(name), semicolons: splitsBySemicolon(formula, at + 1) })
    } else if (sign === ')') calls.pop()
    if (sign !== ',') {
      out += sign
      continue
    }
    const call = calls.at(-1)
    const digits = /\d/.test(formula[at - 1] ?? '') && /\d/.test(formula[at + 1] ?? '')
    const splits = call && !call.semicolons && (call.english || !digits || CELL_BEFORE.test(formula.slice(0, at)))
    out += splits ? ';' : digits ? '.' : ','
  }
  return out
}
