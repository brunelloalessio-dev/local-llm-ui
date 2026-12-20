import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { DOCUMENT_MAX, cleanDocumentText } from '../../shared/documentParts'
import type { Testi } from '../../shared/lingue/index'
import { OFFICE_EXTENSIONS, officeText } from '../../shared/office/officeText'
import type { Attachment } from '../../shared/types'
import { AUDIO_MAX, FILE_MAX, PDF_PAGES_MAX } from '../../shared/limits'
import { emailText } from '../../shared/emailText'
import { invoiceText } from '../../shared/invoice'
import { joinPdfPages, type PdfPage } from '../../shared/pdfPages'
import { scannedPdfText } from './scannedPdf'

// pdf.js parses in a worker, which has to be one of the page's own files.
GlobalWorkerOptions.workerSrc = workerUrl

/** A PDF whose pages hold only pictures: the caller may attach the pages as photos instead. */
export class ScannedPdfError extends Error {}

/** Audio files the Mac can turn into text. */
const AUDIO_EXTENSIONS = ['m4a', 'mp3', 'wav', 'aac', 'aif', 'aiff', 'caf', 'mp4']

/**
 * Whether a file is a recording the Mac can transcribe.
 *
 * @param file The file.
 * @returns True for audio types and the usual audio extensions.
 */
export function isAudioFile(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() || ''
  return file.type.startsWith('audio/') || AUDIO_EXTENSIONS.includes(ext)
}

/**
 * Transcribes an audio file with the speech recognition of the Mac, in the window.
 *
 * @param file The recording.
 * @param ext Its extension, in lower case.
 * @param texts Error messages in the user's language.
 * @returns The words, to be cleaned up like any other document.
 * @throws If this computer cannot transcribe, or the file cannot be read.
 */
async function audioText(file: File, ext: string, texts: Testi['allegati']): Promise<string> {
  const transcribe = window.lume.transcribeAudio
  if (!transcribe || file.size > AUDIO_MAX) throw new Error(texts.audioIlleggibile)
  const answer = await transcribe(new Uint8Array(await file.arrayBuffer()), ext, navigator.language || 'it-IT')
  if ('error' in answer) throw new Error(texts.audioIlleggibile)
  return answer.text
}

/**
 * Cleans up the text of a document and cuts it to the length the app accepts.
 *
 * @param name File name, shortened to 120 characters.
 * @param text Raw text of the file.
 * @param texts Error messages in the user's language.
 * @returns The document, with `tagliato` true if part of the text was left out.
 * @throws If no text is left after cleaning up.
 */
function trimDocument(name: string, text: string, texts: Testi['allegati']): Attachment {
  const clean = cleanDocumentText(text)
  if (clean.length < 1) throw new Error(texts.senzaTesto)
  const cut = clean.length > DOCUMENT_MAX
  return { nome: name.slice(0, 120), testo: clean.slice(0, DOCUMENT_MAX), tagliato: cut }
}

/**
 * Extracts the text of a PDF, one paragraph per page, up to `PDF_PAGES_MAX` pages.
 * If there are more, a closing line says that they were not read.
 *
 * @param file The PDF.
 * @returns The text, empty if the pages hold only pictures.
 */
async function pdfText(file: File): Promise<string> {
  const data = new Uint8Array(await file.arrayBuffer())
  const loading = getDocument({ data })
  const pdf = await loading.promise
  try {
    const pages = Math.min(pdf.numPages, PDF_PAGES_MAX)
    const found: PdfPage[] = []
    for (let index = 1; index <= pages; index += 1) {
      const page = await pdf.getPage(index)
      const content = await page.getTextContent()
      const line = content.items.map((item) => ('str' in item ? item.str : '')).join(' ')
      found.push({ number: index, text: line })
    }
    return joinPdfPages(found, pdf.numPages > PDF_PAGES_MAX ? PDF_PAGES_MAX : null)
  } finally {
    await loading.destroy()
  }
}

/**
 * Turns a file picked by the user into a text attachment. Accepts PDF, Word, Excel and plain text formats.
 *
 * @param file The file to read.
 * @param texts Error messages in the user's language.
 * @returns The document, ready to be sent with a message.
 * @throws If the file is too big, of another kind, unreadable or without text.
 */
export async function prepareDocument(file: File, texts: Testi['allegati']): Promise<Attachment> {
  const document = await documentText(file, texts)
  // Only in the window: a browser never says where a file is.
  const path = window.lume.originals?.pathOf(file)
  return path ? { ...document, originalPath: path } : document
}

/** What `prepareDocument` reads out of the file. */
async function documentText(file: File, texts: Testi['allegati']): Promise<Attachment> {
  const name = (file.name || 'documento').replace(/[\r\n]/g, ' ').trim() || 'documento'
  const ext = name.split('.').pop()?.toLowerCase() || ''
  if (isAudioFile(file)) return trimDocument(name, await audioText(file, ext, texts), texts)
  if (file.size > FILE_MAX) throw new Error(texts.documentoPesante)
  if (ext === 'xml' || ext === 'p7m') {
    // An e-invoice is written out as a few lines; any other XML stays as it is.
    const invoice = invoiceText(new Uint8Array(await file.arrayBuffer()), ext === 'p7m', texts.invoice)
    if (invoice !== null) return trimDocument(name, invoice, texts)
    if (ext === 'p7m') throw new Error(texts.soloTesto)
    return trimDocument(name, await file.text(), texts)
  }
  if (ext === 'eml') {
    // A saved e-mail is written out as sender, date, subject and body.
    const mail = emailText(await file.text(), texts.email)
    if (mail === null) throw new Error(texts.soloTesto)
    return trimDocument(name, mail, texts)
  }
  const plainText = file.type.startsWith('text/') || ['txt', 'md', 'markdown', 'csv', 'json'].includes(ext)
  if (file.type === 'application/pdf' || ext === 'pdf') {
    try {
      return trimDocument(name, await pdfText(file), texts)
    } catch (error) {
      // ! `senzaTesto` is thrown by `trimDocument` and must get through: anything else means a broken PDF.
      if (error instanceof Error && error.message === texts.senzaTesto) {
        // On the Mac the pages are read with Apple's Vision; elsewhere the caller attaches them as photos.
        const scanned = await scannedPdfText(file)
        if (scanned) return trimDocument(name, scanned, texts)
        throw new ScannedPdfError(texts.senzaTesto)
      }
      throw new Error(texts.pdfIlleggibile)
    }
  }
  if (OFFICE_EXTENSIONS.includes(ext)) {
    let text: string
    try {
      text = await officeText(new Uint8Array(await file.arrayBuffer()), ext)
    } catch {
      throw new Error(texts.officeUnreadable)
    }
    return trimDocument(name, text, texts)
  }
  if (ext === 'doc' || ext === 'xls') {
    // The old formats are read on the computer only: the phone's page does not carry those readers.
    if (!window.lume.readOldOffice || file.size > FILE_MAX) throw new Error(texts.oldOffice)
    const text = await window.lume.readOldOffice(new Uint8Array(await file.arrayBuffer()), ext)
    if (text === null) throw new Error(texts.officeUnreadable)
    return trimDocument(name, text, texts)
  }
  if (!plainText) throw new Error(texts.soloTesto)
  return trimDocument(name, await file.text(), texts)
}
