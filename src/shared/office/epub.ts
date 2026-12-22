/**
 * Reads a book in the ePub format: a zip of web pages, with a file that says their order and one with the titles.
 * The text is cut at the chapters, so that an answer can cite them. Logic only.
 */
import { EPUB_TITLES_MAX } from '../limits'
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

/** A page of the book as text, a paragraph to a line, with an empty line between them. */
function pageText(xhtml: string): string {
  const lines: string[] = ['']
  let skipping = 0
  // The line that says which kind of page it is would be read as text.
  for (const piece of xmlPieces(xhtml.replace(/<!DOCTYPE[^>[]*(?:\[[^\]]*\])?[^>]*>/i, ''))) {
    if (piece.kind === 'text') {
      if (!skipping) lines[lines.length - 1] += signed(piece.text).replace(/\s+/g, ' ')
      continue
    }
    const name = piece.name.toLowerCase()
    if (SKIPPED.has(name)) skipping = Math.max(0, skipping + (piece.kind === 'open' ? 1 : -1))
    else if (BLOCKS.has(name) || name === 'br') lines.push('')
  }
  return lines
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n\n')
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

/** The title of each page that starts a chapter, from the table of contents: `nav` of ePub 3 or `ncx` of ePub 2. */
function titlesOf(toc: string, path: string): Map<string, string> {
  const titles = new Map<string, string>()
  let label = ''
  let target = ''
  /** Keeps a title for its page: the first one, as those after it are parts of the chapter. */
  const keep = () => {
    const title = oneLine(signed(label), EPUB_TITLES_MAX)
    if (target && title && !titles.has(target)) titles.set(target, title)
    label = ''
    target = ''
  }
  for (const piece of xmlPieces(toc)) {
    if (piece.kind === 'text') label += piece.text
    else if (piece.kind === 'open' && (piece.name === 'navPoint' || piece.name === 'a')) {
      label = ''
      target = piece.name === 'a' ? resolved(path, piece.attributes.href ?? '') : ''
    } else if (piece.kind === 'open' && piece.name === 'content') {
      target = resolved(path, piece.attributes.src ?? '')
      keep()
    } else if (piece.kind === 'close' && piece.name === 'a') keep()
  }
  return titles
}

/** The number a title says: «Capitolo 3», «III», «3. Il faro»; or null. */
function numberIn(title: string): number | null {
  const [, figures, letters] =
    /^(?:(?:capitolo|chapter|cap\.)\s+)?(?:(\d{1,3})|([ivxlc]{1,7}))(?=$|[\s.:–—-])/i.exec(title.trim()) ?? []
  if (figures) return Number(figures)
  if (!letters) return null
  const values = [...letters.toLowerCase()].map((letter) => ROMAN[letter])
  return values.reduce((sum, value, index) => sum + (value < (values[index + 1] ?? 0) ? -value : value), 0)
}

/**
 * The numbers of the chapters. When the book numbers its own, those are kept, and what comes before the first one
 * (a preface) has none; otherwise they are counted.
 */
function numbersOf(titles: string[]): (number | null)[] {
  const own = titles.map(numberIn)
  const said = own.filter((number) => number !== null)
  const rising = said.every((number, index) => index === 0 || number > said[index - 1])
  if (said.length < 2 || !rising || said.length < titles.length / 2) return titles.map((_, index) => index + 1)
  let last: number | null = null
  return own.map((number) => {
    // An afterword goes on counting: under the last chapter it would be cited as part of it.
    last = number ?? (last === null ? null : last + 1)
    return last
  })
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
  const titles = titlesOf(await read(book.toc), book.toc)

  const chapters: { title: string; text: string }[] = []
  for (const page of book.pages) {
    // ! The page with the table of contents is a list of titles: read as a chapter it would find everything.
    if (page === book.toc) continue
    const xhtml = await read(page)
    const text = pageText(xhtml)
    if (!text) continue
    const title = titles.size ? titles.get(page) : /<h[1-3][\s>]/i.test(xhtml) ? text.split('\n')[0] : undefined
    const last = chapters[chapters.length - 1]
    if (title !== undefined || !last) chapters.push({ title: title ?? '', text })
    else last.text += `\n\n${text}`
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
