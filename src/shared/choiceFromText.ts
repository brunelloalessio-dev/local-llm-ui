/**
 * A question the model asked in plain text, with a short list of answers at the end, turned into the
 * question with buttons. Some models never call `chiedi_scelta` and write the choices as a list instead.
 * Only a clear shape counts: the answer ends with a question line and then two to four short list items,
 * nothing after them. The question ends with «?», or with «:» when every item ends with «?». Logic only, with no Electron and no DOM.
 */
import { CHOICE_OPTION_MAX, CHOICE_OPTIONS_MAX, CHOICE_OPTIONS_MIN, CHOICE_QUESTION_MAX } from './limits'
import { choiceFrom, type ChoiceQuestion } from './choiceQuestion'

/** A list item: a bullet or a number, then the text. */
const ITEM = /^\s*(?:[-*•]|\d{1,2}[.)])\s+(\S.*)$/

/** The text of an item without bold marks or an ending full stop, comma or semicolon. */
const cleanItem = (text: string): string =>
  text
    .replace(/\*\*|__/g, '')
    .replace(/[.,;]\s*$/, '')
    .trim()

/**
 * The last line with text before a line.
 *
 * @param lines - the answer, line by line
 * @param from - the line to look above
 * @returns its index, or -1 when there is none
 */
function lineBefore(lines: string[], from: number): number {
  let at = from - 1
  while (at >= 0 && !lines[at].trim()) at--
  return at
}

/** The text of a line without bold marks, or empty when there is no such line. */
const textOf = (lines: string[], at: number): string => (at >= 0 ? lines[at].replace(/\*\*|__/g, '').trim() : '')

/**
 * Finds the question with choices at the end of an answer.
 *
 * @param text - the whole answer of the model
 * @returns the question, and what stays of the answer without it; null when the shape is not clear
 * @example choiceFromText('Quale?\n- Celsius\n- Fahrenheit') // { choice: { question: 'Quale?', options: [...] }, rest: '' }
 */
export function choiceFromText(text: string): { choice: ChoiceQuestion; rest: string } | null {
  const lines = text.replace(/\s+$/, '').split('\n')
  let start = lines.length
  while (start > 0 && ITEM.test(lines[start - 1])) start--
  const count = lines.length - start
  if (count < CHOICE_OPTIONS_MIN || count > CHOICE_OPTIONS_MAX) return null
  // The line just before the list (a blank line may sit between) is the question.
  let at = lineBefore(lines, start)
  let question = textOf(lines, at)
  const raw = lines.slice(start).map((line) => (ITEM.exec(line)?.[1] ?? '').trim())
  // * Also «Vuoi convertirli in:» followed by «Fahrenheit?», «Kelvin?»: the question mark moved to the items.
  const itemsAsk = raw.every((item) => item.endsWith('?'))
  // * And «In che unità?» then «Ho bisogno di sapere se ti riferisci a:» then the list: the question is above.
  if (question.endsWith(':') && !itemsAsk) {
    const above = lineBefore(lines, at)
    if (textOf(lines, above).endsWith('?') && !ITEM.test(lines[above] ?? '')) {
      at = above
      question = textOf(lines, at)
    }
  }
  const asked = question.endsWith('?') || (question.endsWith(':') && itemsAsk)
  if (!asked || question.length > CHOICE_QUESTION_MAX || ITEM.test(lines[at])) return null
  const options = raw.map((item) => cleanItem(item.replace(/\?\s*$/, '')))
  if (options.some((option) => !option || option.length > CHOICE_OPTION_MAX || option.split(/\s+/).length > 8))
    return null
  const choice = choiceFrom({ question, options })
  // Repeated choices are dropped by `choiceFrom`: the list was not a set of answers.
  if (!choice || choice.options.length !== count || options.length > CHOICE_OPTIONS_MAX) return null
  return { choice, rest: lines.slice(0, at).join('\n').replace(/\s+$/, '') }
}
