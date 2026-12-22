/** The words of a Markdown text to translate, without the signs that make titles, lists and tables. Logic only. */

/** The sign at the start of a line: title, bullet, quote, number of a list. */
const SIGN = /^(\s*(?:#{1,6}|[-*+]|>|\d+[.)])\s+)?(.*)$/s
/** The line of dashes under the heading of a table. */
const RULE = /^\s*\|?[\s:|-]+\|?\s*$/
const hasWords = (text: string): boolean => /\p{L}{2}/u.test(text)

/**
 * Goes over the words of a text and puts others in their place.
 *
 * @param markdown - the text
 * @param change - gives what to write for each piece with words
 * @returns the text with the new words and the same signs
 */
function mapWords(markdown: string, change: (text: string) => string): string {
  const swap = (text: string) => (hasWords(text) ? text.replace(text.trim(), () => change(text.trim())) : text)
  return markdown
    .split('\n')
    .map((line) => {
      if (RULE.test(line)) return line
      if (line.trimStart().startsWith('|')) return line.split('|').map(swap).join('|')
      const [, sign = '', text] = SIGN.exec(line) ?? ['', '', line]
      return sign + swap(text)
    })
    .join('\n')
}

/** The pieces to translate, each once, in order. @param markdown - the text */
export function markdownTexts(markdown: string): string[] {
  const found = new Set<string>()
  mapWords(markdown, (text) => (found.add(text), text))
  return [...found]
}

/**
 * The same text with other words.
 *
 * @param markdown - the text
 * @param texts - what to put in place of each piece; one that is not there stays as it is
 * @returns the text; a line or a bar in a translation would break a table, and becomes a space or a slash
 */
export const markdownWithTexts = (markdown: string, texts: Map<string, string>): string =>
  mapWords(markdown, (text) => (texts.get(text) ?? text).replace(/\s*\n\s*/g, ' ').replace(/\|/g, '/'))
