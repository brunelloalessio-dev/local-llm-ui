import { xmlPieces, type XmlPiece } from './xml'

/** Parts whose content is not part of what one reads: settings, old copies of moved or drawn text. */
const SKIPPED = new Set(['rPr', 'tabs', 'moveFrom', 'Fallback', 'pPrChange'])

/** What the body of a Word document holds, beyond its running text. */
export type DocxBody = {
  /** Paragraphs and lists one per line, table cells separated by « | », note marks where the notes are. */
  text: string
  /** The text of each text box (and shape with text), in the order they appear. */
  boxes: string[]
  /** For each comment, by its id, the words of the body it is about. */
  commented: Map<string, string>
}

/**
 * The value of an attribute whatever its prefix (`w:id`, `id`).
 *
 * @param piece - an opening tag
 * @param name - the attribute without prefix
 * @returns its value, empty when missing
 */
export function attributeOf(piece: XmlPiece, name: string): string {
  if (piece.kind !== 'open') return ''
  const found = Object.entries(piece.attributes).find(([key]) => key === name || key.endsWith(`:${name}`))
  return found?.[1] ?? ''
}

/**
 * The text of a Word document's body. Footnotes and endnotes leave a mark where they are referred to
 * («[nota 1]», «[nota di chiusura 1]»: the notes themselves are in their own files); text boxes are taken
 * out of the line they sit in and returned apart; the words under each comment are kept to quote them.
 * Text deleted with tracked changes is not read.
 *
 * @param xml - the content of `word/document.xml` (or of a header, a footer, a note)
 * @returns the text, the boxes and the commented words
 * @example docxBody('<w:p><w:r><w:t>Ciao</w:t></w:r></w:p>').text // 'Ciao'
 */
export function docxBody(xml: string): DocxBody {
  const lines: string[] = []
  const boxes: string[] = []
  // A text box is a little document inside a paragraph: its lines go apart, the paragraph around it goes on.
  const boxLines: string[][] = []
  const outer: string[] = []
  // One entry per open table (they can be nested): the cells of the current row.
  const rows: string[][] = []
  const cells: string[][] = []
  const commented = new Map<string, string>()
  const openComments = new Set<string>()
  let paragraph = ''
  let listItem = false
  let inText = false
  let skipped = 0

  /**
   * Puts a finished line in the cell being read, the text box, or the document.
   *
   * @param line - the line
   */
  const add = (line: string) => (cells.at(-1) ?? boxLines.at(-1) ?? lines).push(line)
  /**
   * Adds words to the paragraph and to the comments that cover them.
   *
   * @param words - the text
   */
  const write = (words: string) => {
    paragraph += words
    for (const id of openComments) commented.set(id, (commented.get(id) ?? '') + words)
  }

  for (const piece of xmlPieces(xml)) {
    if (piece.kind === 'text') {
      if (inText && !skipped) write(piece.text)
      continue
    }
    const { kind, name } = piece
    if (SKIPPED.has(name)) skipped += kind === 'open' ? 1 : -1
    if (skipped) continue
    if (kind === 'open') {
      if (name === 't') inText = true
      else if (name === 'tab') write('\t')
      else if (name === 'br' || name === 'cr') write('\n')
      else if (name === 'numPr') listItem = true
      else if (name === 'tr') rows.push([])
      else if (name === 'tc') cells.push([])
      else if (name === 'footnoteReference') paragraph += `[nota ${attributeOf(piece, 'id')}]`
      else if (name === 'endnoteReference') paragraph += `[nota di chiusura ${attributeOf(piece, 'id')}]`
      else if (name === 'commentRangeStart') openComments.add(attributeOf(piece, 'id'))
      else if (name === 'commentRangeEnd') openComments.delete(attributeOf(piece, 'id'))
      else if (name === 'txbxContent') {
        boxLines.push([])
        outer.push(paragraph)
        paragraph = ''
      }
    } else if (name === 't') {
      inText = false
    } else if (name === 'p') {
      add(listItem && paragraph ? `- ${paragraph}` : paragraph)
      paragraph = ''
      listItem = false
    } else if (name === 'tc') {
      const cell = cells.pop()
      rows.at(-1)?.push((cell ?? []).filter(Boolean).join(' '))
    } else if (name === 'tr') {
      const row = rows.pop()
      if (row?.some(Boolean)) add(row.join(' | '))
    } else if (name === 'txbxContent') {
      const box = (boxLines.pop() ?? []).filter(Boolean).join('\n')
      if (box) boxes.push(box)
      paragraph = outer.pop() ?? ''
    }
  }
  return { text: lines.join('\n'), boxes, commented }
}

/**
 * The text of a Word document's body alone, for the callers that want only the running text.
 *
 * @param xml - the content of `word/document.xml`
 * @returns the text
 */
export const docxText = (xml: string): string => docxBody(xml).text

/** One note or comment of a Word document. */
export type DocxNote = { id: string; text: string; author?: string }

/**
 * The footnotes, endnotes or comments of a Word document, from their own file. The separators Word keeps
 * among the footnotes are left out.
 *
 * @param xml - the content of `word/footnotes.xml`, `word/endnotes.xml` or `word/comments.xml`
 * @param tag - `footnote`, `endnote` or `comment`
 * @returns the notes in order, with their text on one line
 */
export function docxNotes(xml: string, tag: 'footnote' | 'endnote' | 'comment'): DocxNote[] {
  const notes: DocxNote[] = []
  let current: DocxNote | null = null
  let inText = false
  for (const piece of xmlPieces(xml)) {
    if (piece.kind === 'text') {
      if (current && inText) current.text += piece.text
    } else if (piece.name === tag) {
      if (piece.kind === 'open') {
        const separator = /separator|continuation/i.test(attributeOf(piece, 'type'))
        const author = attributeOf(piece, 'author')
        current = separator ? null : { id: attributeOf(piece, 'id'), text: '', ...(author ? { author } : {}) }
      } else {
        if (current?.text.trim()) notes.push({ ...current, text: current.text.replace(/\s+/g, ' ').trim() })
        current = null
      }
    } else if (piece.name === 't') inText = piece.kind === 'open'
    else if (piece.name === 'p' && piece.kind === 'close' && current) current.text += ' '
  }
  return notes
}
