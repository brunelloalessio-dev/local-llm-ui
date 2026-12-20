/**
 * Finds a passage selected on screen inside the Markdown of an answer, and takes the model's
 * new version of it. No Electron and no DOM: what is selected on screen is plain text, while the
 * answer is stored as Markdown, so the two are matched by skipping the marks.
 */
import { PASSAGE_REPLY_MAX } from './limits'
import { cutText } from './validate'

/** Where a passage is in the Markdown: `start` included, `end` excluded. */
export type PassageSpan = { start: number; end: number }

/** Marks at the start of a line that the screen does not show: headings, quotes, lists, ticks. */
const LINE_MARKS = /^[ \t]*(?:#{1,6}[ \t]+|>[ \t]?|[-*+][ \t]+|\d+[.)][ \t]+|\[[ xX]\][ \t]+)/

/** Characters of emphasis and code that only change how the text looks. */
const STYLE_MARKS = new Set(['*', '_', '`', '~'])

/**
 * The text as the screen shows it, with whitespace collapsed, and where each of its characters is.
 *
 * @param markdown - the answer
 * @returns `text` and, for each of its characters, the index in the Markdown
 */
function visibleText(markdown: string): { text: string; at: number[] } {
  let text = ''
  const at: number[] = []
  let i = 0
  /** Adds one visible character; runs of whitespace become one space. */
  const put = (char: string, from: number) => {
    const space = /\s/.test(char)
    if (space && (text === '' || text.endsWith(' '))) return
    text += space ? ' ' : char
    at.push(from)
  }
  while (i < markdown.length) {
    if (i === 0 || markdown[i - 1] === '\n') {
      // Several marks can follow each other, as in «> - [ ] task».
      let mark = LINE_MARKS.exec(markdown.slice(i))
      while (mark && mark[0].length > 0) {
        i += mark[0].length
        mark = LINE_MARKS.exec(markdown.slice(i))
      }
      if (i >= markdown.length) break
    }
    const char = markdown[i]
    if (char === '\\' && i + 1 < markdown.length) {
      put(markdown[i + 1], i + 1)
      i += 2
    } else if (STYLE_MARKS.has(char) || char === '[') {
      i += 1
    } else if (char === ']' && markdown[i + 1] === '(') {
      // The address of a link is not on screen: skip to its closing parenthesis.
      const close = markdown.indexOf(')', i + 2)
      i = close < 0 ? markdown.length : close + 1
    } else {
      put(char, i)
      i += 1
    }
  }
  return { text, at }
}

/** Marks that open and close in pairs: a passage must not cut one of them in half. */
const PAIRED_MARKS = ['**', '~~', '`'] as const

/**
 * How many times a mark appears in a text, a double star not counting as two single ones.
 *
 * @param text - the text
 * @param mark - the mark
 * @returns the count
 */
function countMark(text: string, mark: string): number {
  return text.split(mark).length - 1
}

/**
 * Widens a passage so that it does not cut a bold, a strike, a piece of code or a link in half:
 * otherwise putting a new passage in its place would break the formatting of the answer.
 *
 * @param markdown - the answer
 * @param span - the passage as selected
 * @returns the widened passage
 */
function balancedSpan(markdown: string, span: PassageSpan): PassageSpan {
  let { start, end } = span
  // Marks right before or after the passage belong to it: «**faro**» rather than «faro**».
  while (start > 0 && STYLE_MARKS.has(markdown[start - 1])) start -= 1
  while (end < markdown.length && STYLE_MARKS.has(markdown[end])) end += 1
  for (const mark of PAIRED_MARKS) {
    if (countMark(markdown.slice(start, end), mark) % 2 === 0) continue
    const next = markdown.indexOf(mark, end)
    if (next >= 0) end = next + mark.length
  }
  // A link cut in half takes its brackets and its address.
  const slice = markdown.slice(start, end)
  if (slice.lastIndexOf('[') > slice.lastIndexOf(']')) {
    const close = markdown.indexOf(')', markdown.indexOf('](', end))
    if (markdown.indexOf('](', end) >= 0 && close >= 0) end = close + 1
  }
  if (slice.indexOf(']') >= 0 && (slice.indexOf('[') < 0 || slice.indexOf('[') > slice.indexOf(']'))) {
    const open = markdown.lastIndexOf('[', start)
    if (open >= 0) start = open
  }
  return { start, end }
}

/**
 * The text a piece of Markdown shows on screen, with whitespace collapsed.
 *
 * @param markdown - any Markdown
 * @returns the visible text
 */
export function shownText(markdown: string): string {
  return visibleText(markdown).text.trim()
}

/**
 * Finds a passage selected on screen in the Markdown of the answer.
 *
 * @param markdown - the answer as stored
 * @param selected - the text selected on screen
 * @returns where it is, widened to whole marks, or null if it is not there or is there more than once
 *   (the wrong one would change)
 * @example locatePassage('Un **faro** ha una lente.', 'faro ha') // { start: 3, end: 13 }: «**faro** ha»
 */
export function locatePassage(markdown: string, selected: string): PassageSpan | null {
  const wanted = selected.replace(/\s+/g, ' ').trim()
  if (!wanted) return null
  const { text, at } = visibleText(markdown)
  const first = text.indexOf(wanted)
  if (first < 0 || text.indexOf(wanted, first + 1) >= 0) return null
  return balancedSpan(markdown, { start: at[first], end: at[first + wanted.length - 1] + 1 })
}

/**
 * The model's new passage, without what models tend to wrap around it.
 *
 * @param raw - what the model answered
 * @returns the passage, or empty if nothing usable came back
 */
export function cleanPassage(raw: unknown): string {
  let text = cutText(raw, PASSAGE_REPLY_MAX * 2).trim()
  // A model sometimes repeats the label or puts the whole thing in quotes.
  text = text.replace(/^(?:pezzo nuovo|nuovo pezzo|new passage)\s*:\s*/i, '')
  const pairs: Array<[string, string]> = [
    ['«', '»'],
    ['“', '”'],
    ['"', '"']
  ]
  for (const [open, close] of pairs) {
    if (text.length > 2 && text.startsWith(open) && text.endsWith(close)) text = text.slice(1, -1).trim()
  }
  return text.length > PASSAGE_REPLY_MAX ? '' : text
}

/**
 * Puts the new passage in place of the old one.
 *
 * @param markdown - the answer
 * @param span - where the old passage is
 * @param passage - the new one
 * @returns the new answer
 */
export function replaceSpan(markdown: string, span: PassageSpan, passage: string): string {
  return markdown.slice(0, span.start) + passage + markdown.slice(span.end)
}
