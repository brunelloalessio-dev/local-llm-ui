/**
 * Text of a PDF, read where the folder listing is built.
 * One attached PDF is still read by the page: this is only for a file inside a folder.
 * pdf.js is loaded on the first PDF, so opening the app does not pull it in.
 */
import { PDF_PAGES_MAX } from '../shared/limits'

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

/**
 * The text of a PDF, one paragraph per page, up to `PDF_PAGES_MAX` pages.
 *
 * @param bytes The file.
 * @returns The text, empty when the pages hold only pictures.
 * @throws When the file is not a PDF that can be opened.
 */
export async function pdfPlainText(bytes: Uint8Array): Promise<string> {
  const { getDocument } = await loadPdfJs()
  // A copy: pdf.js may take ownership of the buffer it is given.
  const loading = getDocument({ data: new Uint8Array(bytes) })
  try {
    const pdf = await loading.promise
    const pages = Math.min(pdf.numPages, PDF_PAGES_MAX)
    const blocks: string[] = []
    for (let index = 1; index <= pages; index += 1) {
      const page = await pdf.getPage(index)
      const content = await page.getTextContent()
      const line = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (line) blocks.push(line)
    }
    // Same sentence the page adds, so the model hears it either way.
    if (pdf.numPages > PDF_PAGES_MAX) {
      blocks.push(`Il documento continua oltre le prime ${PDF_PAGES_MAX} pagine, che non sono state lette.`)
    }
    return blocks.join('\n\n')
  } finally {
    await loading.destroy()
  }
}
