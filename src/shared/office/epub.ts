/**
 * Reads a book in the ePub format: a zip of web pages, with a file that says their order and one with the titles.
 * The text is cut at the chapters, so that an answer can cite them. Logic only.
 */
import { EPUB_TITLES_MAX, PROJECT_DOCUMENT_CHARS } from '../limits'
import { oneLine } from '../validate'
import { xmlPieces } from './xml'
import type { ZipReader } from './zip'

/** The book is sold with a lock: Fioca does not open those. */
export class ProtectedBookError extends Error {}

/** Locks on the fonts only: the words can be read. */
const FONT_LOCKS = ['http://www.idpf.org/2008/embedding', 'http://ns.adobe.com/pdf/enc#RC']
/** What starts a new line. */
const BLOCKS = new Set(
  'p div h1 h2 h3 h4 h5 h6 li tr blockquote section article dt dd pre figure figcaption hr'.split(' ')
)
/** What is not text of the book. */
const SKIPPED = new Set(['head', 'script', 'style', 'svg', 'math'])
/** Signs web pages write with a name that plain XML does not know. */
const SIGNS: Record<string, string> = {
  nbsp: ' ',
  agrave: 'à',
  egrave: 'è',
  eacute: 'é',
  igrave: 'ì',
  ograve: 'ò',
  ugrave: 'ù',
  Egrave: 'È',
  Agrave: 'À',
  Eacute: 'É',
  Igrave: 'Ì',
  Ograve: 'Ò',
  Ugrave: 'Ù',
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  shy: '',
  ccedil: 'ç',
  ouml: 'ö',
  uuml: 'ü',
  auml: 'ä',
  deg: '°',
  copy: '©'
}
const ROMAN: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 }

/** Puts the named signs in their place. */
const signed = (text: string): string => text.replace(/&(\w+);/g, (whole, name: string) => SIGNS[name] ?? whole)

/** A piece of a page of the book: the place it starts from, and its paragraphs with an empty line between them. */
type Piece = { anchor: string; text: string }

/**
 * A page of the book as text, cut at the places the table of contents points to.
 *
 * @param xhtml - the page
 * @param anchors - the ids where a chapter starts
 * @returns the pieces in order, the first from the top of the page
 */
function pageText(xhtml: string, anchors: Set<string>): Piece[] {
  const pieces: { anchor: string; lines: string[] }[] = [{ anchor: '', lines: [''] }]
  let skipping = 0
  // The line that says which kind of page it is would be read as text.
  for (const piece of xmlPieces(xhtml.replace(/<!DOCTYPE[^>[<]*(?:\[[^\]<]*\][^>[<]*)?>/i, ''))) {
    const { lines } = pieces[pieces.length - 1]
    if (piece.kind === 'text') {
      if (!skipping) lines[lines.length - 1] += signed(piece.text).replace(/\s+/g, ' ')
      continue
    }
    const id = piece.kind === 'open' ? (piece.attributes.id ?? piece.attributes.name ?? '') : ''
    if (id && anchors.has(id)) pieces.push({ anchor: id, lines: [''] })
    const name = piece.name.toLowerCase()
    if (SKIPPED.has(name)) skipping = Math.max(0, skipping + (piece.kind === 'open' ? 1 : -1))
    else if (BLOCKS.has(name) || name === 'br') pieces[pieces.length - 1].lines.push('')
  }
  return pieces.map(({ anchor, lines }) => ({
    anchor,
    text: lines
      .map((line) => line.trim())
      .filter(Boolean)
      .join('\n\n')
  }))
}

/** The path of a file named by another, without what follows «#». */
function resolved(from: string, href: string): string {
  const parts = from.split('/').slice(0, -1)
  let path = href.split('#')[0]
  try {
    path = decodeURIComponent(path)
  } catch {
    // A percent sign that is not an escape: the name is as it is.
  }
  for (const part of path.split('/')) {
    if (part === '..') parts.pop()
    else if (part && part !== '.') parts.push(part)
  }
  return parts.join('/')
}

/** The order of the pages, the title and the author, and the file with the titles of the chapters. */
function packageOf(opf: string, path: string) {
  const files = new Map<string, { path: string; nav: boolean; ncx: boolean }>()
  const order: string[] = []
  const about = { title: '', creator: '' }
  let inside: keyof typeof about | null = null
  for (const piece of xmlPieces(opf)) {
    if (piece.kind === 'text') {
      if (inside && !about[inside]) about[inside] = oneLine(signed(piece.text), EPUB_TITLES_MAX)
      continue
    }
    if (piece.kind === 'close') {
      inside = null
      continue
    }
    const { id = '', href = '', idref = '', properties = '', 'media-type': type = '' } = piece.attributes
    if (piece.name === 'title' || piece.name === 'creator') inside = piece.name
    else if (piece.name === 'item')
      files.set(id, { path: resolved(path, href), nav: /\bnav\b/.test(properties), ncx: type.includes('dtbncx') })
    else if (piece.name === 'itemref') order.push(idref)
  }
  const pages = order.flatMap((id) => files.get(id)?.path ?? [])
  const all = [...files.values()]
  return { ...about, pages, toc: all.find(({ nav }) => nav)?.path ?? all.find(({ ncx }) => ncx)?.path ?? '' }
}

/** A line of the table of contents: where it points, and how deep it is under the others. */
type TocLine = { page: string; anchor: string; title: string; depth: number }

/**
 * The table of contents: `nav` of ePub 3 or `ncx` of ePub 2. ! Only the contents: the same file may also list the
 * numbers of the printed pages and the landmarks, which are not chapters.
 */
function tocOf(toc: string, path: string): TocLine[] {
  const found: TocLine[] = []
  let inside = 0
  let depth = 0
  let label = ''
  let href: string | null = null
  /** Keeps a line, once both its words and its place are known. */
  const keep = (target: string) => {
    const title = oneLine(signed(label), EPUB_TITLES_MAX)
    const [, anchor = ''] = target.split('#')
    if (title && target) found.push({ page: resolved(path, target), anchor, title, depth })
    label = ''
  }
  for (const piece of xmlPieces(toc)) {
    if (piece.kind === 'text') {
      if (inside) label += piece.text
      continue
    }
    const opens = piece.kind === 'open'
    if (piece.name === 'navMap') inside += opens ? 1 : -1
    else if (piece.name === 'nav') {
      const kind = opens ? (piece.attributes['epub:type'] ?? 'toc') : ''
      inside = opens && /\btoc\b/.test(kind) ? 1 : 0
    } else if (!inside) continue
    else if (piece.name === 'navPoint' || piece.name === 'ol') depth += opens ? 1 : -1
    else if (opens && piece.name === 'content') keep(piece.attributes.src ?? '')
    else if (piece.name === 'a' && opens) {
      label = ''
      href = piece.attributes.href ?? ''
    } else if (piece.name === 'a' && href !== null) {
      keep(href)
      href = null
    }
    if (opens && piece.name === 'navLabel') label = ''
  }
  return found
}

/** Numbers of a chapter written in words. */
const IN_WORDS = 'primo secondo terzo quarto quinto sesto settimo ottavo nono decimo'.split(' ')

/**
 * The number a title says: «Capitolo 3», «Capitolo terzo», «III», «3. Il faro»; or null. ! «Il faro» is not 49: without
 * the word «capitolo» a number stands alone or before a sign, and a Roman one is in capitals.
 */
function numberIn(title: string): number | null {
  const [, word, rest = ''] = /^(?:(capitolo|chapter|cap\.)\s+)?(.*)$/i.exec(title.trim()) ?? []
  const [, found] = (word ? /^([\p{L}\d]+)/u : /^(\d{1,3}|[IVXLC]{1,7})(?=$|\s*[.:)–—-])/).exec(rest) ?? []
  if (!found) return null
  if (/^\d{1,3}$/.test(found)) return Number(found)
  const named = IN_WORDS.indexOf(found.toLowerCase())
  if (named >= 0) return named + 1
  if (!/^[ivxlc]{1,7}$/i.test(found)) return null
  const values = [...found.toLowerCase()].map((letter) => ROMAN[letter])
  return values.reduce((sum, value, index) => sum + (value < (values[index + 1] ?? 0) ? -value : value), 0)
}

/**
 * The lines of the contents that start a chapter: those of the first level that numbers them, with what is above it
 * (parts, a preface); without numbers, the first level that has more than two. What is below is inside a chapter.
 */
function chapterLines(lines: TocLine[]): TocLine[] {
  const depths = [...new Set(lines.map(({ depth }) => depth))].sort((a, b) => a - b)
  const at = (depth: number) => lines.filter((line) => line.depth === depth)
  const chosen =
    depths.find((depth) => at(depth).filter(({ title }) => numberIn(title) !== null).length > 1) ??
    depths.find((depth) => at(depth).length > 2) ??
    depths[0]
  return lines.filter(({ depth }) => depth <= chosen)
}

/**
 * The numbers of the chapters. When the book numbers its own, one after the other, those are kept: what comes before
 * or between them (a preface, the title of a part) has none, and what comes after goes on counting, or it would be
 * cited as the last chapter. Otherwise the chapters with a title are counted.
 */
function numbersOf(titles: string[]): (number | null)[] {
  const own = titles.map(numberIn)
  const said = own.filter((number) => number !== null)
  if (said.length > 1 && said.every((number, index) => index === 0 || number === said[index - 1] + 1)) {
    const end = own.lastIndexOf(said[said.length - 1])
    return own.map((number, index) => number ?? (index > end ? said[said.length - 1] + index - end : null))
  }
  let count = 0
  return titles.map((title) => (title ? (count += 1) : null))
}

/**
 * The text of a book, cut at its chapters with «[capitolo N]».
 *
 * @param read - the opened `.epub`
 * @returns title, author and list of the chapters, then the chapters
 * @throws ProtectedBookError when it is locked, or an error when it is not a book
 */
export async function epubText(read: ZipReader): Promise<string> {
  const locks = [...xmlPieces(await read('META-INF/encryption.xml'))].flatMap((piece) =>
    piece.kind === 'open' && piece.name === 'EncryptionMethod' ? [piece.attributes.Algorithm ?? ''] : []
  )
  if (locks.some((lock) => !FONT_LOCKS.includes(lock))) throw new ProtectedBookError('Protected book')
  const root = [...xmlPieces(await read('META-INF/container.xml'))].find(
    (piece) => piece.kind === 'open' && piece.name === 'rootfile'
  )
  const path = root?.kind === 'open' ? (root.attributes['full-path'] ?? '') : ''
  const book = packageOf(await read(path), path)
  if (!book.pages.length) throw new Error('Not a book')
  const lines = chapterLines(tocOf(await read(book.toc), book.toc))

  const chapters: { title: string; text: string }[] = []
  let length = 0
  // The title of a page with only a picture waits for the words after it.
  let waiting: string | undefined
  for (const page of new Set(book.pages)) {
    // ! The page with the table of contents is a list of titles: read as a chapter it would find everything.
    if (page === book.toc) continue
    // ! A book made on purpose can unpack into gigabytes: what would not be kept is not read.
    if (length > PROJECT_DOCUMENT_CHARS) break
    const xhtml = await read(page)
    const here = new Map<string, string>()
    for (const { page: of, anchor, title } of lines) if (of === page && !here.has(anchor)) here.set(anchor, title)
    const pieces = pageText(xhtml, new Set([...here.keys()].filter(Boolean)))
    // A place that is not in the page means the page itself.
    const lost = [...here].find(([anchor]) => anchor && !pieces.some((piece) => piece.anchor === anchor))
    if (lost && !here.has('')) here.set('', lost[1])
    for (const { anchor, text } of pieces) {
      const heading = !lines.length && /<h[1-3][\s>]/i.test(xhtml) ? text.split('\n')[0] : undefined
      const title = here.get(anchor) ?? heading
      if (!text) {
        waiting = title ?? waiting
        continue
      }
      const named = title ?? waiting
      waiting = undefined
      length += text.length
      const last = chapters[chapters.length - 1]
      if (named !== undefined || !last) chapters.push({ title: named ?? '', text })
      else last.text += `\n\n${text}`
    }
  }
  const numbers = numbersOf(chapters.map(({ title }) => title))
  const list = chapters.flatMap(({ title }, index) => (numbers[index] && title ? [`${numbers[index]}) ${title}`] : []))
  const about =
    `Libro: «${book.title || 'senza titolo'}»${book.creator ? `, di ${book.creator}` : ''}. ` +
    'Prima di ogni capitolo c’è «[capitolo N]», messo dal programma: dopo un fatto preso dal libro scrivilo così.\n' +
    `Capitoli: ${list.join('; ')}`
  const body = chapters.map(({ text }, index) => (numbers[index] ? `[capitolo ${numbers[index]}]\n${text}` : text))
  return [about, ...body].join('\n\n')
}
