/**
 * Text of a PDF, read where the folder listing is built.
 * One attached PDF is still read by the page: this is only for a file inside a folder.
 * pdf.js is loaded on the first PDF, so opening the app does not pull it in.
 */
import { outlineChapters, type OutlineLine, type OutlineNode } from '../shared/bookChapters'
import { CHAPTERS_MAX, PDF_PAGES_MAX } from '../shared/limits'
import { askWhenLocked, type AskPassword } from '../shared/pdfPassword'
import type { PlacedText } from '../shared/pdfLayout'
import { joinPdfPages, type PdfPage } from '../shared/pdfPages'
import { isText } from '../shared/validate'

type PdfJs = typeof import('pdfjs-dist/legacy/build/pdf.mjs')

/** pdf.js, with its worker code already on this thread. The packaged app has no `node_modules`. */
let pdfJs: Promise<PdfJs> | null = null

/**
 * Loads pdf.js once. The worker runs on this thread: Node has no real one here.
 *
 * @returns The library, ready to open a file.
 */
function loadPdfJs(): Promise<PdfJs> {
  pdfJs ??= import('pdfjs-dist/legacy/build/pdf.worker.mjs').then(async (worker) => {
    ;(globalThis as { pdfjsWorker?: { WorkerMessageHandler: unknown } }).pdfjsWorker = worker
    return import('pdfjs-dist/legacy/build/pdf.mjs')
  })
  return pdfJs
}

/** A PDF too long to be read whole: a part of it would be lost without a word. */
export class LongPdfError extends Error {}

/**
 * The words of a PDF with their place on each page, to find its titles and tables again.
 *
 * @param bytes The file.
 * @param ask Asks for the password of a locked file.
 * @returns The words of every page; none for a page that is only a picture.
 * @throws `LongPdfError` over `PDF_PAGES_MAX` pages; anything else when it cannot be opened.
 */
export async function pdfPlaced(bytes: Uint8Array, ask: AskPassword): Promise<PlacedText[][]> {
  const { getDocument } = await loadPdfJs()
  const loading = getDocument({ data: new Uint8Array(bytes) })
  askWhenLocked(loading, ask)
  try {
    const pdf = await loading.promise
    if (pdf.numPages > PDF_PAGES_MAX) throw new LongPdfError()
    const pages: PlacedText[][] = []
    for (let index = 1; index <= pdf.numPages; index += 1) {
      const { items } = await (await pdf.getPage(index)).getTextContent()
      pages.push(
        items.flatMap((item) => {
          if (!('str' in item)) return []
          // The matrix of the text: how large the letters are, and where they start.
          const [, , slant, tall, x, y] = item.transform as number[]
          return [{ text: item.str, x, y, width: item.width, size: Math.hypot(slant, tall) || item.height }]
        })
      )
    }
    return pages
  } finally {
    await loading.destroy()
  }
}

/** What pdf.js gives of a line of the table of contents, as far as it is used here. */
type RawLine = { title: string; dest: string | unknown[] | null; items: RawLine[] }

/**
 * The chapters of a PDF, from its table of contents.
 *
 * @param bytes The file.
 * @returns Titles and pages, empty when there is no table of contents, or the file is locked or broken.
 */
export async function pdfChapters(bytes: Uint8Array): Promise<OutlineLine[]> {
  const { getDocument } = await loadPdfJs()
  const loading = getDocument({ data: new Uint8Array(bytes) })
  try {
    const pdf = await loading.promise
    /** The page a line points to, from 1; 0 when it points out of the file. */
    const pageOf = async ({ dest }: RawLine): Promise<number> => {
      const place = isText(dest) ? await pdf.getDestination(dest) : dest
      const [target] = place ?? []
      if (Number.isInteger(target)) return Number(target) + 1
      return target ? (await pdf.getPageIndex(target as Parameters<typeof pdf.getPageIndex>[0])) + 1 : 0
    }
    /** The lines with their page, those under them too: a book has some hundreds at most. */
    const read = (lines: RawLine[], depth = 0): Promise<OutlineNode[]> =>
      Promise.all(
        lines.slice(0, CHAPTERS_MAX).map(async (line) => ({
          title: line.title,
          page: await pageOf(line).catch(() => 0),
          items: depth < 3 ? await read(line.items ?? [], depth + 1) : []
        }))
      )
    return outlineChapters(await read(((await pdf.getOutline()) ?? []) as RawLine[]))
  } catch {
    return []
  } finally {
    await loading.destroy()
  }
}

/**
 * The text of a PDF, one paragraph per page, up to `PDF_PAGES_MAX` pages.
 *
 * @param bytes The file.
 * @param ask Asks for the password of a locked file; without it, a locked file does not open.
 * @param most How many pages are read, when not the usual ones.
 * @returns The text, empty when the pages hold only pictures.
 * @throws When the file is not a PDF that can be opened.
 */
export async function pdfPlainText(bytes: Uint8Array, ask?: AskPassword, most = PDF_PAGES_MAX): Promise<string> {
  const { getDocument } = await loadPdfJs()
  // A copy: pdf.js may take ownership of the buffer it is given.
  const loading = getDocument({ data: new Uint8Array(bytes) })
  if (ask) askWhenLocked(loading, ask)
  try {
    const pdf = await loading.promise
    const pages = Math.min(pdf.numPages, most)
    const found: PdfPage[] = []
    for (let index = 1; index <= pages; index += 1) {
      const page = await pdf.getPage(index)
      const content = await page.getTextContent()
      const line = content.items.map((item) => ('str' in item ? item.str : '')).join(' ')
      found.push({ number: index, text: line })
    }
    // Same sentence the page adds, so the model hears it either way.
    return joinPdfPages(found, pdf.numPages > most ? most : null)
  } finally {
    await loading.destroy()
  }
}
