/**
 * Puts other words in a Word file and leaves the rest as it is: styles, titles, lists, tables, pictures, headers. The
 * words of a paragraph go where its longest piece was, so a word in bold in the middle of a sentence loses it.
 */
import { openZip } from './zip'
import { zipOf } from './zipWrite'

/** The parts of the file that hold text to read. */
export const TEXT_PARTS = /^word\/(?:document|header\d*|footer\d*|footnotes|endnotes)\.xml$/

/** Where the words of a sentence are in the XML: the content of each `w:t`, and where its tag starts. */
export type Piece = { tag: number; start: number; end: number }

/** The words of a piece of XML, its signs back as they are read. */
export const decode = (text: string): string =>
  text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(?:x([\da-f]+)|(\d+));/gi, (_all, hex?: string, plain?: string) =>
      String.fromCodePoint(hex ? parseInt(hex, 16) : Number(plain))
    )
    .replace(/&amp;/g, '&')
/** Words as they can stand in the XML. */
export const encode = (text: string): string =>
  text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

/**
 * Paragraphs, words, and what the words on its two sides must not go over: tabs, new lines, notes, and the fields Word
 * works out by itself, such as the number of the page.
 */
const TAGS = /<(\/?)w:(p|t|tab|ptab|br|cr|fldChar|fldSimple|footnoteReference|endnoteReference)(?=[\s/>])[^>]*?(\/?)>/g

/** The sentences of a part. A tab or a new line inside a paragraph keeps its two sides apart. */
export function sentences(xml: string): Piece[][] {
  const out: Piece[][] = []
  // A text box is a paragraph inside a paragraph: each has its own words.
  const open: Piece[][] = []
  let start = -1
  let at = 0
  const close = (pieces: Piece[] | undefined) => {
    if (pieces?.length) out.push(pieces)
  }
  for (const match of xml.matchAll(TAGS)) {
    const [tag, closing, name, alone] = match
    if (name === 't') {
      if (closing && start >= 0) open.at(-1)?.push({ tag: at, start, end: match.index })
      start = closing || alone ? -1 : match.index + tag.length
      at = match.index
    } else if (name === 'p') {
      if (closing) close(open.pop())
      else if (!alone) open.push([])
    } else if (open.length) close(open.splice(-1, 1, [])[0])
  }
  // In the order they are read, also when a box is inside a paragraph.
  return out.sort((a, b) => a[0].start - b[0].start)
}

const textOf = (xml: string, pieces: Piece[]): string =>
  decode(pieces.map(({ start, end }) => xml.slice(start, end)).join(''))
/** Whether there is something to translate: a figure or a sign alone is the same in every language. */
const hasWords = (text: string): boolean => /\p{L}{2}/u.test(text)

/** The parts with text of a file, the body first. */
const partsOf = (names: string[]): string[] =>
  names
    .filter((name) => TEXT_PARTS.test(name))
    .sort((a, b) => Number(b.includes('document')) - Number(a.includes('document')))

/**
 * The sentences of a Word file, each once.
 *
 * @param file - the .docx
 * @returns them, without spaces around, in the order of the document
 * @throws If it is not a Word file.
 */
export async function docxTexts(file: Uint8Array): Promise<string[]> {
  const read = openZip(file)
  const found = new Set<string>()
  for (const part of partsOf(read.names)) {
    const xml = await read(part)
    for (const pieces of sentences(xml)) {
      const text = textOf(xml, pieces).trim()
      if (hasWords(text)) found.add(text)
    }
  }
  return [...found]
}

/**
 * The same Word file with other words.
 *
 * @param file - the .docx
 * @param texts - what to put in place of each sentence; one that is not there stays as it is
 * @returns the new file
 */
export async function docxWithTexts(file: Uint8Array, texts: Map<string, string>): Promise<Uint8Array> {
  const read = openZip(file)
  const files: [string, string | Uint8Array][] = []
  for (const name of read.names) {
    if (!TEXT_PARTS.test(name)) {
      files.push([name, await read.bytes(name)])
      continue
    }
    const xml = await read(name)
    const changes: (Piece & { text: string })[] = []
    for (const pieces of sentences(xml)) {
      const whole = textOf(xml, pieces)
      const other = texts.get(whole.trim())
      if (other === undefined) continue
      const longest = pieces.reduce((best, piece) => (piece.end - piece.start > best.end - best.start ? piece : best))
      const [before, after] = [/^\s*/.exec(whole)?.[0] ?? '', /\s*$/.exec(whole)?.[0] ?? '']
      for (const piece of pieces) changes.push({ ...piece, text: piece === longest ? before + other + after : '' })
    }
    let made = ''
    let at = 0
    for (const { tag, end, text } of changes.sort((a, b) => a.tag - b.tag)) {
      // ! Without `preserve` Word drops the spaces at the two ends, and two words become one.
      made += `${xml.slice(at, tag)}<w:t xml:space="preserve">${encode(text)}`
      at = end
    }
    files.push([name, made + xml.slice(at)])
  }
  return zipOf(files)
}
