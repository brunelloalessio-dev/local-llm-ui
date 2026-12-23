/**
 * A text written with Fioca, beside the chat: paragraphs, titles and lists, with bold and italic. It is kept as plain
 * Markdown, which the model reads and writes too. Logic only: the editor turns these blocks into its own document.
 */

import { KEPT_NAME_MAX } from './limits'
import { isObject, oneLine } from './validate'

/** What a block is. A list is a run of blocks of its kind: there is no list inside a list. */
export type WritingKind = 'p' | 'h1' | 'h2' | 'bullet' | 'number'

/** Some words that share a look. `change` marks the ones the model would add or take away, until someone decides. */
export type WritingRun = {
  /** A line break inside a block is `\n`. */
  text: string
  bold?: true
  italic?: true
  change?: { id: number; kind: 'ins' | 'del' }
}

export type WritingBlock = { kind: WritingKind; runs: WritingRun[] }

/** Changes proposed by the model on a text: what it had read, and what it would write. */
export type WritingProposal = { id: string; base: string; revised: string }

/** The text of a kept thing, as it travels and stays on disk. */
export type WritingOnDisk = {
  text: string
  proposal?: WritingProposal
  /** Grows at every change: tells a screen that somebody else wrote meanwhile. */
  rev: number
  /** The open editor that wrote last. */
  by?: string
  /** Set once the person has chosen the name: until then it follows the first line. */
  named?: true
}

/** Written on a message sent with a text beside the chat, and on the answer that proposed changes to it. */
export type WritingOnMessage = { id: string; name: string; changes?: number }

/**
 * Checks what a saved message says of a text.
 *
 * @param value - what the file held
 * @returns it, or undefined when something is wrong
 */
export function writingOnMessageFrom(value: unknown): WritingOnMessage | undefined {
  if (!isObject(value)) return undefined
  const [id, name] = [oneLine(value.id, 80), oneLine(value.name, KEPT_NAME_MAX)]
  const changes = Number.isSafeInteger(value.changes) && Number(value.changes) > 0 ? Number(value.changes) : 0
  return id && name ? { id, name, ...(changes && { changes }) } : undefined
}

/** The words of a block, without their look. */
export const wordsOf = (block: WritingBlock): string => block.runs.map((run) => run.text).join('')

/** Whether two runs look the same and belong to the same change. */
const alike = (a: WritingRun, b: WritingRun): boolean =>
  a.bold === b.bold && a.italic === b.italic && a.change?.id === b.change?.id && a.change?.kind === b.change?.kind

/**
 * Joins runs that look the same, and drops the empty ones.
 *
 * @param runs - the runs, in order
 * @returns new runs
 */
export function tidyRuns(runs: WritingRun[]): WritingRun[] {
  const out: WritingRun[] = []
  for (const run of runs) {
    if (!run.text) continue
    const last = out[out.length - 1]
    if (last && alike(last, run)) out[out.length - 1] = { ...last, text: last.text + run.text }
    else out.push(run)
  }
  return out
}

/**
 * Reads bold and italic. A star that opens nothing or never closes is a star.
 *
 * @param source - the words of one block, with `**`, `*` and `\` before a character that means itself
 * @returns the runs
 * @example readRuns('un **bel** 2 * 3') // 'un ', bold 'bel', ' 2 * 3'
 */
export function readRuns(source: string): WritingRun[] {
  const pieces: { text: string; mark?: 'bold' | 'italic' }[] = []
  /** Where the bold and the italic still open began. */
  const open: { bold: number; italic: number } = { bold: -1, italic: -1 }
  let text = ''
  let at = 0
  while (at < source.length) {
    const char = source[at]
    if (char === '\\' && /[\\*#+•.)-]/.test(source[at + 1] ?? '')) {
      text += source[at + 1]
      at += 2
      continue
    }
    if (char !== '*') {
      text += char
      at += 1
      continue
    }
    const stars = /^\*+/.exec(source.slice(at))![0].length
    // Three stars open or close both: the one opened last closes first.
    const mark = stars === 1 || (stars === 3 && open.italic >= 0 && open.bold < 0) ? 'italic' : 'bold'
    const token = mark === 'bold' ? '**' : '*'
    const closes = open[mark] >= 0
    const near = closes ? source[at - 1] : source.slice(at).replace(/^\*+/, '')[0]
    if (stars > 3 || !near || /\s/.test(near)) {
      text += source.slice(at, at + stars)
      at += stars
      continue
    }
    pieces.push({ text })
    text = ''
    open[mark] = closes ? -1 : pieces.length
    pieces.push({ text: token, mark })
    at += token.length
  }
  pieces.push({ text })
  let [bold, italic] = [false, false]
  const runs = pieces.map((piece, index): WritingRun => {
    // What never closed is written as it was.
    const lone = piece.mark && open[piece.mark] === index
    if (piece.mark === 'bold' && !lone) bold = !bold
    if (piece.mark === 'italic' && !lone) italic = !italic
    const shown = piece.mark && !lone ? '' : piece.text
    return { text: shown, ...(bold && { bold: true as const }), ...(italic && { italic: true as const }) }
  })
  return tidyRuns(runs)
}

/** Writes runs with stars around what is bold or italic. Spaces at the edges stay outside: the stars would not hold there. */
function writeRuns(runs: WritingRun[]): string {
  const flat = tidyRuns(
    runs.flatMap(({ text, bold, italic }) => {
      if (!bold && !italic) return [{ text }]
      const [, before, words, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!
      return [{ text: before }, words ? { text: words, bold, italic } : { text: '' }, { text: after }]
    })
  )
  let [out, bold, italic] = ['', false, false]
  for (const run of [...flat, { text: '' } as WritingRun]) {
    const [toBold, toItalic] = [run.bold === true, run.italic === true]
    // Italic closes before bold when both end, and three stars are read the same way.
    if (bold !== toBold) out += '**'
    if (italic !== toItalic) out += '*'
    ;[bold, italic] = [toBold, toItalic]
    out += run.text.replace(/[\\*]/g, '\\$&')
  }
  return out
}

/** The beginning of a line that would make it a title or an entry of a list. */
const MARKER = /^( {0,3})(#{1,6}|[-+•]|\d{1,9}[.)])(?= |$)/

/** Puts a `\` before the beginning of a line that is not meant as a title or a list. */
const escapeLine = (line: string): string =>
  line.replace(MARKER, (_all, space: string, mark: string) =>
    /^\d/.test(mark) ? `${space}${mark.slice(0, -1)}\\${mark.slice(-1)}` : `${space}\\${mark}`
  )

/**
 * Cuts a paragraph where it has an empty line inside: on paper those are two paragraphs.
 *
 * @param block - the paragraph
 * @returns the paragraphs, or the block itself when there is nothing to cut
 */
function cutAtGaps(block: WritingBlock): WritingBlock[] {
  if (block.kind !== 'p' || !/^\n|\n\n|\n$/.test(wordsOf(block))) return [block]
  const lines: WritingRun[][] = [[]]
  for (const run of block.runs)
    run.text.split('\n').forEach((text, index) => {
      if (index) lines.push([])
      lines[lines.length - 1].push({ ...run, text })
    })
  const out: WritingRun[][] = []
  let joined = false
  for (const line of lines) {
    const empty = !line.some((run) => run.text)
    if (!empty && joined) out[out.length - 1].push({ text: '\n' }, ...line)
    else if (!empty) out.push(line)
    joined = !empty
  }
  return (out.length ? out : [[]]).map((runs) => ({ kind: 'p' as const, runs: tidyRuns(runs) }))
}

/**
 * Writes blocks as Markdown. Blocks are parted by an empty line, entries of the same list by a line break.
 *
 * @param blocks - the blocks; changes still to decide are written as they are, so settle them first
 * @returns the text; reading it back gives the same words
 */
export function writeWriting(blocks: WritingBlock[]): string {
  let out = ''
  let count = 0
  blocks.flatMap(cutAtGaps).forEach((block, index, all) => {
    const before = all[index - 1]
    const listed = block.kind === 'bullet' || block.kind === 'number'
    count = block.kind === 'number' ? (before?.kind === 'number' ? count + 1 : 1) : 0
    const lines = writeRuns(block.runs).split('\n')
    const inside = block.kind === 'p' ? lines : lines.filter((line) => line.trim())
    const words = inside.map(escapeLine)
    if (index) out += listed && before.kind === block.kind ? '\n' : '\n\n'
    if (block.kind === 'p') out += words.join('\n')
    // A title is one line.
    else if (block.kind === 'h1' || block.kind === 'h2')
      out += `${block.kind === 'h1' ? '#' : '##'} ${inside.join(' ')}`
    else out += `${block.kind === 'bullet' ? '-' : `${count}.`} ${words.join('\n  ')}`
  })
  return out
}

/** A line that begins a title or an entry of a list: the hashes, the dash or the number, then the words. */
const LINE = /^ {0,3}(?:(#{1,6})|([-+•*])|(\d{1,9}[.)]))(?: (.*)|)$/

/**
 * Reads a text back into blocks.
 *
 * @param text - Markdown, from the disk or from the model
 * @returns the blocks; an empty line more than needed is an empty paragraph
 */
export function readWriting(text: string): WritingBlock[] {
  if (!text) return []
  const blocks: WritingBlock[] = []
  for (const chunk of text.replace(/\r\n?/g, '\n').split('\n\n')) {
    /** The lines of the blocks of this chunk; a title ends with its line. */
    const found: { kind: WritingKind; lines: string[] }[] = []
    for (const line of chunk.split('\n')) {
      const [mark, title, dash, number, words = ''] = LINE.exec(line) ?? []
      const last = found[found.length - 1]
      if (mark !== undefined)
        found.push({
          kind: title ? (title.length === 1 ? 'h1' : 'h2') : dash ? 'bullet' : number ? 'number' : 'p',
          lines: [words]
        })
      else if (last && (last.kind === 'bullet' || last.kind === 'number')) last.lines.push(line.replace(/^ {2}/, ''))
      else if (last?.kind === 'p') last.lines.push(line)
      else found.push({ kind: 'p', lines: [line] })
    }
    blocks.push(...found.map(({ kind, lines }) => ({ kind, runs: readRuns(lines.join('\n')) })))
  }
  return blocks
}

/**
 * The text a model wrote, as a text of Fioca: without the fence some put around it and without empty paragraphs.
 *
 * @param text - what the model gave
 * @returns the text
 */
export function fromModel(text: string): string {
  const bare = text.trim().replace(/^```[a-z]*\n([\s\S]*?)\n?```$/i, '$1')
  const blocks = readWriting(
    bare
      .replace(/(?<!_)__([^_]+)__(?!_)/g, '**$1**')
      .replace(/\n[ \t]*(?=\n)/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^( *(?:[-*+•]|\d{1,9}[.)]|#{1,6})) {2,}/gm, '$1 ')
      // A year at the beginning of a line is not the number of a list.
      .replace(/^( *\d{3,9})([.)] )/gm, '$1\\$2')
  )
  return writeWriting(blocks.filter((block) => wordsOf(block).trim() && !/^\s*[-*]{3,}\s*$/.test(wordsOf(block))))
}

/**
 * A name for a text nobody has named: its first line with words.
 *
 * @param text - the text
 * @param max - the longest name
 * @returns the name, or nothing for an empty text
 */
export function nameFrom(text: string, max: number): string {
  const first =
    readWriting(text)
      .map((block) => wordsOf(block).replace(/\s+/g, ' ').trim())
      .find(Boolean) ?? ''
  return first.length > max ? `${first.slice(0, max - 1).trimEnd()}…` : first
}
