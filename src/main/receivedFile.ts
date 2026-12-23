// A file that came from outside (Telegram, the share sheet of a phone), turned into what a chat message carries.
import { DOCUMENT_MAX, cleanDocumentText } from '../shared/documentParts'
import { IMAGE_URL_MAX } from '../shared/limits'
import { OFFICE_EXTENSIONS, officeText } from '../shared/office/officeText'
import type { Attachment } from '../shared/types'
import { OLD_OFFICE_EXTENSIONS, oldOfficeText } from './oldOffice'
import { pdfPlainText } from './pdfText'
import { smallPhoto } from './sentPhoto'

/** What the message will carry: one photo as a data URL, or one document. */
export type ReadAttachment = { images?: string[]; documenti?: Attachment[] }

/** Written files, besides Office and PDF. */
const TEXT_EXTENSIONS = ['txt', 'md', 'markdown', 'csv', 'json']

/**
 * Whether a document can be read from its extension.
 *
 * @param extension in lower case
 * @returns true for PDF, Office and texts
 */
export const isReadable = (extension: string): boolean =>
  ['pdf', ...OFFICE_EXTENSIONS, ...OLD_OFFICE_EXTENSIONS, ...TEXT_EXTENSIONS].includes(extension)

/**
 * A document as an attachment.
 *
 * @param bytes the file
 * @param extension what it is; anything that is not PDF or Office is read as text
 * @param name the name to show
 * @returns the attachment, or null when there is no text in it
 */
export async function readDocument(bytes: Uint8Array, extension: string, name: string): Promise<ReadAttachment | null> {
  let raw = ''
  try {
    if (extension === 'pdf') raw = await pdfPlainText(bytes)
    else if (OFFICE_EXTENSIONS.includes(extension)) raw = await officeText(bytes, extension)
    else if (OLD_OFFICE_EXTENSIONS.includes(extension)) raw = await oldOfficeText(bytes, extension)
    else raw = new TextDecoder().decode(bytes)
  } catch {
    return null
  }
  const text = cleanDocumentText(raw)
  if (!text) return null
  return { documenti: [{ nome: name, testo: text.slice(0, DOCUMENT_MAX), tagliato: text.length > DOCUMENT_MAX }] }
}

/**
 * A photo as an attachment, upright and small enough to be kept with the chat.
 *
 * @param bytes the photo
 * @param type its type; `image/heic` is read only on the Mac
 * @param shrink how it is made smaller; a test passes its own
 * @returns the attachment, or null when it cannot be read
 */
export async function readPhoto(
  bytes: Uint8Array,
  type: 'image/jpeg' | 'image/png' | 'image/heic',
  shrink = smallPhoto
): Promise<ReadAttachment | null> {
  const url = await shrink(bytes, type).catch(() => null)
  return url && url.length <= IMAGE_URL_MAX ? { images: [url] } : null
}
