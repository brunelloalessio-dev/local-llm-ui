/**
 * Formulas in an answer, made ready for remark-math. Models write them three ways: `$…$`, `$$…$$`, and the
 * LaTeX brackets `\(…\)` and `\[…\]`, which remark-math does not read. A dollar is also money («5$», «$10»):
 * that one is escaped, so a price never turns half a sentence into a formula. Code is left as written.
 */

/** Fenced blocks (``` or ~~~) and inline code: what is inside is never touched. */
const CODE = /(```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]*`)/g

/** A number written as money right after a dollar: «$10», «$1.200,50», then a space, punctuation or the end. */
const MONEY_AFTER = /^\d[\d.,]*(?=[\s.,;:!?)]|$)/

/**
 * Escapes the dollars of one line that are money, and keeps the pairs that are formulas.
 *
 * @param line - one line of prose, with `$$` already left alone
 * @returns the line with money dollars as `\$`
 */
function escapeMoney(line: string): string {
  let out = ''
  let index = 0
  while (index < line.length) {
    const at = line.indexOf('$', index)
    if (at < 0) return out + line.slice(index)
    out += line.slice(index, at)
    // A double dollar, or one already escaped, is not ours to judge.
    if (line[at + 1] === '$' || line[at - 1] === '\\') {
      const end = line[at + 1] === '$' ? at + 2 : at + 1
      out += line.slice(at, end)
      index = end
      continue
    }
    const after = line.slice(at + 1)
    const afterDigit = /\d ?$/.test(line.slice(0, at))
    const close = line.indexOf('$', at + 1)
    const money = afterDigit || /^\s/.test(after) || MONEY_AFTER.test(after) || close < 0
    if (money) {
      out += '\\$'
      index = at + 1
      continue
    }
    // A formula: copied whole, its closing dollar included.
    out += line.slice(at, close + 1)
    index = close + 1
  }
  return out
}

/**
 * Turns the formulas of a piece of prose into what remark-math reads.
 *
 * @param prose - text with no code in it
 * @returns the same text with LaTeX brackets as dollars and money dollars escaped
 */
function proseMath(prose: string): string {
  const bracketed = prose
    .replace(/\\\[([\s\S]+?)\\\]/g, (_all, body: string) => `$$\n${body.trim()}\n$$`)
    .replace(/\\\((.+?)\\\)/g, (_all, body: string) => `$${body}$`)
  return bracketed.split('\n').map(escapeMoney).join('\n')
}

/**
 * The text of an answer with its formulas ready for remark-math and its money left as text.
 *
 * @param text - the Markdown of the answer
 * @returns the Markdown to render
 * @example mathText('Vale \\(x^2\\), costa 5$') // 'Vale $x^2$, costa 5\\$'
 */
export function mathText(text: string): string {
  return text
    .split(CODE)
    .map((piece, index) => (index % 2 === 1 ? piece : proseMath(piece)))
    .join('')
}

/**
 * Whether an answer has a formula, so the formula renderer is needed at all.
 *
 * @param text - the Markdown of the answer
 * @returns true when, outside code, a dollar or a LaTeX bracket is left that is not money
 */
export function hasMath(text: string): boolean {
  return text.split(CODE).some((piece, index) => index % 2 === 0 && /(^|[^\\])\$/.test(proseMath(piece)))
}
