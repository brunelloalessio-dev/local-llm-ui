import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { DOCUMENT_MAX } from '../../shared/documentParts'
import type { Testi } from '../../shared/lingue/index'
import type { Attachment } from '../../shared/types'

// Limits on what is read in the page: file size in bytes and pages of a PDF.
const FILE_MAX = 20 * 1024 * 1024
const PAGINE_MAX = 120

// pdf.js parses in a worker, which has to be one of the page's own files.
GlobalWorkerOptions.workerSrc = workerUrl

/**
 * Cleans up the text of a document and cuts it to the length the app accepts.
 *
 * @param nome File name, shortened to 120 characters.
 * @param testo Raw text of the file.
 * @param testi Error messages in the user's language.
 * @returns The document, with `tagliato` true if part of the text was left out.
 * @throws If no text is left after cleaning up.
 */
function taglia(nome: string, testo: string, testi: Testi['allegati']): Attachment {
  const pulito = testo.replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  if (pulito.length < 1) throw new Error(testi.senzaTesto)
  const tagliato = pulito.length > DOCUMENT_MAX
  return { nome: nome.slice(0, 120), testo: pulito.slice(0, DOCUMENT_MAX), tagliato }
}

/**
 * Extracts the text of a PDF, one paragraph per page, up to `PAGINE_MAX` pages.
 * If there are more, a closing line says that they were not read.
 *
 * @param file The PDF.
 * @returns The text, empty if the pages hold only pictures.
 */
async function testoPdf(file: File): Promise<string> {
  const data = new Uint8Array(await file.arrayBuffer())
  const loading = getDocument({ data })
  const pdf = await loading.promise
  try {
    const pagine = Math.min(pdf.numPages, PAGINE_MAX)
    const blocchi: string[] = []
    for (let indice = 1; indice <= pagine; indice += 1) {
      const page = await pdf.getPage(indice)
      const content = await page.getTextContent()
      const riga = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (riga) blocchi.push(riga)
    }
    if (pdf.numPages > PAGINE_MAX) blocchi.push(`Il documento continua oltre le prime ${PAGINE_MAX} pagine, che non sono state lette.`)
    return blocchi.join('\n\n')
  } finally {
    await loading.destroy()
  }
}

/**
 * Turns a file picked by the user into a text attachment. Accepts PDF and plain text formats.
 *
 * @param file The file to read.
 * @param testi Error messages in the user's language.
 * @returns The document, ready to be sent with a message.
 * @throws If the file is too big, of another kind, unreadable or without text.
 */
export async function preparaDocumento(file: File, testi: Testi['allegati']): Promise<Attachment> {
  if (file.size > FILE_MAX) throw new Error(testi.documentoPesante)
  const nome = (file.name || 'documento').replace(/[\r\n]/g, ' ').trim() || 'documento'
  const ext = nome.split('.').pop()?.toLowerCase() || ''
  const testoPuro = file.type.startsWith('text/') || ['txt', 'md', 'markdown', 'csv', 'json'].includes(ext)
  if (file.type === 'application/pdf' || ext === 'pdf') {
    try {
      return taglia(nome, await testoPdf(file), testi)
    } catch (error) {
      // ! `senzaTesto` is thrown by `taglia` and must get through: anything else means a broken PDF.
      if (error instanceof Error && error.message === testi.senzaTesto) throw error
      throw new Error(testi.pdfIlleggibile)
    }
  }
  if (!testoPuro) throw new Error(testi.soloTesto)
  return taglia(nome, await file.text(), testi)
}
