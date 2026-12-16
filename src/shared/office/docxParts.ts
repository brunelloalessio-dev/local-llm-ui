import { chartText } from './chart'
import { docxBody, docxNotes, docxText } from './docx'
import type { ZipReader } from './zip'

/** Most headers, footers and charts read from one document: a file made on purpose may list thousands. */
const PARTS_MAX = 12
const CHARTS_MAX = 30
/** Longest quote of the commented words: enough to tell where the comment is. */
const QUOTE_MAX = 80

/**
 * The files of the zip whose name matches, in their natural order (header2 before header10).
 *
 * @param read - the opened document
 * @param pattern - what the names look like
 * @param max - how many at most
 * @returns the names
 */
function partsNamed(read: ZipReader, pattern: RegExp, max: number): string[] {
  return read.names
    .filter((name) => pattern.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .slice(0, max)
}

/**
 * A titled block at the end of the text, or nothing when it has no lines.
 *
 * @param title - the name of the part
 * @param lines - its lines
 * @returns the block
 */
const section = (title: string, lines: string[]): string[] =>
  lines.length ? [`— ${title} —\n${lines.join('\n')}`] : []

/**
 * The text of a Word document with everything a reader sees around the body: after the body come the
 * headers and footers (each different one once), the footnotes and endnotes with their numbers, the
 * comments with who wrote them and the words they are about, then the text boxes and the charts.
 *
 * @param read - the opened `.docx`
 * @returns the text, empty if the document holds none
 * @throws If the file has no Word body.
 */
export async function docxWithParts(read: ZipReader): Promise<string> {
  const xml = await read('word/document.xml')
  if (!xml) throw new Error('Not a Word document')
  const body = docxBody(xml)
  /** The different texts of a kind of part, each once. */
  const unique = async (pattern: RegExp) => {
    const texts: string[] = []
    for (const name of partsNamed(read, pattern, PARTS_MAX)) {
      const text = docxText(await read(name)).trim()
      if (text && !texts.includes(text)) texts.push(text)
    }
    return texts
  }
  const headers = await unique(/^word\/header\d*\.xml$/)
  const footers = await unique(/^word\/footer\d*\.xml$/)
  const footnotes = docxNotes(await read('word/footnotes.xml'), 'footnote')
  const endnotes = docxNotes(await read('word/endnotes.xml'), 'endnote')
  const comments = docxNotes(await read('word/comments.xml'), 'comment').map((note) => {
    const quote = body.commented.get(note.id)?.replace(/\s+/g, ' ').trim().slice(0, QUOTE_MAX)
    const who = note.author || 'Commento'
    return quote ? `${who}, su «${quote}»: ${note.text}` : `${who}: ${note.text}`
  })
  const charts: string[] = []
  for (const name of partsNamed(read, /^word\/charts\/chart\d+\.xml$/, CHARTS_MAX)) {
    const text = chartText(await read(name))
    if (text) charts.push(text)
  }
  return [
    ...(body.text.trim() ? [body.text] : []),
    ...section('Intestazione', headers),
    ...section('Piè di pagina', footers),
    ...section(
      'Note',
      footnotes.map((note) => `[nota ${note.id}] ${note.text}`)
    ),
    ...section(
      'Note di chiusura',
      endnotes.map((note) => `[nota di chiusura ${note.id}] ${note.text}`)
    ),
    ...section('Commenti', comments),
    ...section('Riquadri e grafici', [...body.boxes, ...charts])
  ].join('\n\n')
}
