import { LEADING_MARK, PART_MARK } from './partMark'
import type { Attachment } from './types'

/** Beyond this many characters a document is cut. */
export const DOCUMENT_MAX = 150_000
/** Largest part a long document is read in. */
const PART_MAX = 24_000
/** With an external service the context size is unknown: it is assumed large. */
const EXTERNAL_BUDGET = 100_000

/**
 * How many characters of documents fit whole in the context, leaving room for the answer.
 *
 * @param numCtx Context size of the local model, in tokens.
 * @param external The model is on an external service.
 */
export function documentBudget(numCtx: number, external = false): number {
  if (external) return EXTERNAL_BUDGET
  return Math.min(120_000, Math.max(4000, Math.round((numCtx - 4500) * 3.3)))
}

/**
 * How much of a web page is read: with little context four whole pages would not fit.
 *
 * @param numCtx Context size of the local model, in tokens.
 * @param external The model is on an external service.
 */
export function pageChars(numCtx: number, external = false): number {
  return Math.min(8000, Math.max(2000, Math.floor(documentBudget(numCtx, external) / 4)))
}

/**
 * True if the documents together exceed the space, so they must be read in parts.
 *
 * @param attachments Attached documents.
 * @param budget From `documentBudget`.
 */
export function tooLong(attachments: Attachment[], budget: number): boolean {
  return attachments.reduce((total, doc) => total + doc.testo.length, 0) > budget
}

/** Characters of each part, given the space available. */
export function partSize(budget: number): number {
  return Math.min(PART_MAX, budget)
}

/**
 * Cuts a text into parts, preferably at the end of a paragraph or sentence.
 *
 * @param text The whole text.
 * @param size Maximum characters per part.
 * @returns The parts, trimmed and in order.
 */
export function splitIntoParts(text: string, size: number): string[] {
  const parts: string[] = []
  let rest = text
  while (rest.length > size) {
    const head = rest.slice(0, size)
    const cut = ['\n\n', '\n', '. ', ' ']
      .map((mark) => head.lastIndexOf(mark))
      .find((position) => position > size * 0.6)
    const end = cut === undefined ? size : cut + 1
    const part = rest.slice(0, end).trim()
    parts.push(part)
    rest = rest.slice(end).trimStart()
    // A part that starts in the middle of a PDF page, or of a chapter, keeps that page's number, which the code wrote.
    const marks = part.match(new RegExp(PART_MARK, 'g'))
    const page = marks?.at(-1)
    // The marker has to be shorter than the cut, or a tiny part would grow forever.
    if (page && rest && !LEADING_MARK.test(rest) && size > page.length + 32) rest = `${page}\n${rest}`
  }
  if (rest.trim()) parts.push(rest.trim())
  return parts
}

/**
 * The text of a file without the noise: no NUL, no spaces at the end of lines, no runs of empty lines.
 *
 * @param text - the raw text
 * @returns the cleaned text, empty if nothing is left
 */
export function cleanDocumentText(text: string): string {
  return (
    text
      .replace(/\u0000/g, '')
      // The lookbehind keeps a long run of spaces from being scanned once for each of them.
      .replace(/(?<![ \t])[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  )
}
