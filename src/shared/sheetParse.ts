/**
 * Reads a formula of the sheet into a tree. Nothing is ever run as code: what is not a number, a text, a cell or one
 * of the functions of `sheetFunctions.ts` is refused.
 */
import { SHEET_FORMULA_MAX } from './limits'
import { plainCommas } from './sheetCommas'
import { Failure } from './sheetValue'

/** A cell of the sheet, counted from 0, and how it was written («$A$1»). */
export type CellRef = { row: number; column: number; written: string }

/** A piece of a formula. */
export type FormulaNode =
  | { kind: 'number'; number: number }
  | { kind: 'text'; text: string }
  | { kind: 'truth'; truth: boolean }
  | { kind: 'cell'; at: CellRef }
  | { kind: 'range'; from: CellRef; to: CellRef }
  | { kind: 'call'; name: string; args: FormulaNode[] }
  | { kind: 'sign' | 'percent' | 'group'; of: FormulaNode; sign?: string }
  | { kind: 'pair'; sign: string; left: FormulaNode; right: FormulaNode }

/** One word of a formula. */
type Token = { type: 'number' | 'text' | 'cell' | 'name' | 'sign'; value: string }

/** The words a formula is made of, tried in this order at each place. */
const WORDS: [Token['type'], RegExp][] = [
  ['number', /\d+(?:\.\d+)?(?![\w.])/y],
  ['text', /"(?:[^"]|"")*"/y],
  ['cell', /\$?[A-Za-z]{1,2}\$?\d+(?![\w.(])/y],
  ['name', /[A-Za-z][\w.]*/y],
  ['sign', /<=|>=|<>|[-+*/^%=<>();:]/y]
]

const TRUTHS: Record<string, boolean> = { VERO: true, TRUE: true, FALSO: false, FALSE: false }

/** The signs between two values, the ones done last first. */
const LEVELS = [['=', '<>', '<', '>', '<=', '>='], ['+', '-'], ['*', '/'], ['^']]

/** Splits a formula into its words. @param text - without the «=» in front, its commas already plain */
function tokens(text: string): Token[] {
  const out: Token[] = []
  for (let at = 0; at < text.length;) {
    if (/\s/.test(text[at])) {
      at += 1
      continue
    }
    // What is left of a cell that was taken away.
    if (/^#(?:RIF|REF)!/i.test(text.slice(at, at + 5))) throw new Failure('ref')
    const found = WORDS.map(([type, word]) => {
      word.lastIndex = at
      return { type, value: word.exec(text)?.[0] ?? '' }
    }).find((token) => token.value)
    if (!found) throw new Failure('value')
    out.push(found)
    at += found.value.length
  }
  return out
}

/**
 * The column number of letters such as A, C or AB.
 *
 * @param letters - the column, in any case
 * @returns its index from 0
 */
export const columnIndex = (letters: string): number =>
  [...letters.toUpperCase()].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1

/** A written cell as a place in the sheet. */
function cellRef(written: string): CellRef {
  const [letters, digits] = [written.replace(/[^A-Za-z]/g, ''), written.replace(/\D/g, '')]
  return { row: Number(digits) - 1, column: columnIndex(letters), written: written.toUpperCase() }
}

/** Reads the words one after the other. ! The formula has a longest length, so the reading cannot go too deep. */
class Reader {
  private readonly words: Token[]
  private at = 0
  constructor(words: Token[]) {
    this.words = words
  }

  /** Takes the next word when it is this sign. */
  private take(...signs: string[]): string | null {
    const word = this.words[this.at]
    if (word?.type !== 'sign' || !signs.includes(word.value)) return null
    this.at += 1
    return word.value
  }

  /** The whole formula. @throws when something is left over */
  whole(): FormulaNode {
    const node = this.level(0)
    if (this.at < this.words.length) throw new Failure('value')
    return node
  }

  /** Values joined by the signs of a level, from the left. */
  private level(depth: number): FormulaNode {
    if (depth === LEVELS.length) return this.signed()
    let left = this.level(depth + 1)
    for (let sign = this.take(...LEVELS[depth]); sign; sign = this.take(...LEVELS[depth]))
      left = { kind: 'pair', sign, left, right: this.level(depth + 1) }
    return left
  }

  /** ! As in a spreadsheet, the sign in front is done before the power: -2^2 is 4. */
  private signed(): FormulaNode {
    const sign = this.take('-', '+')
    if (sign) return { kind: 'sign', sign, of: this.signed() }
    let node = this.single()
    while (this.take('%')) node = { kind: 'percent', of: node }
    return node
  }

  /** A number, a text, a cell, a range, a function or something in brackets. */
  private single(): FormulaNode {
    if (this.take('(')) {
      const of = this.level(0)
      if (!this.take(')')) throw new Failure('value')
      return { kind: 'group', of }
    }
    const word = this.words[this.at]
    if (!word || word.type === 'sign') throw new Failure('value')
    this.at += 1
    if (word.type === 'number') return { kind: 'number', number: Number(word.value) }
    if (word.type === 'text') return { kind: 'text', text: word.value.slice(1, -1).replace(/""/g, '"') }
    if (word.type === 'name') return this.named(word.value.toUpperCase())
    const from = cellRef(word.value)
    if (!this.take(':')) return { kind: 'cell', at: from }
    const end = this.words[this.at]
    if (end?.type !== 'cell') throw new Failure('value')
    this.at += 1
    return { kind: 'range', from, to: cellRef(end.value) }
  }

  /** True, false, or a function with what is in its brackets. */
  private named(name: string): FormulaNode {
    if (name in TRUTHS) return { kind: 'truth', truth: TRUTHS[name] }
    if (!this.take('(')) throw new Failure('name')
    const args: FormulaNode[] = []
    if (this.take(')')) return { kind: 'call', name, args }
    do args.push(this.level(0))
    while (this.take(';'))
    if (!this.take(')')) throw new Failure('value')
    return { kind: 'call', name, args }
  }
}

/**
 * Reads a formula.
 *
 * @param formula - the text of the cell, starting with «=»
 * @returns its tree
 * @throws `Failure` when it is not a formula Fioca can read
 */
export function parseFormula(formula: string): FormulaNode {
  // ! A formula longer than this is refused before any search.
  if (formula.length > SHEET_FORMULA_MAX) throw new Failure('value')
  // A comma left there has no sure meaning: it is not a word, so the formula is refused.
  return new Reader(tokens(plainCommas(formula.slice(1)))).whole()
}
