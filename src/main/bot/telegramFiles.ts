// A photo or a file sent to the Telegram bot, turned into what a chat message carries.
import { DOCUMENT_MAX, cleanDocumentText } from '../../shared/documentParts'
import { FILE_MAX, IMAGE_URL_MAX } from '../../shared/limits'
import { OFFICE_EXTENSIONS, officeText } from '../../shared/office/officeText'
import { OLD_OFFICE_EXTENSIONS, oldOfficeText } from '../oldOffice'
import type { Attachment } from '../../shared/types'
import { oneLine } from '../../shared/validate'
import { pdfPlainText } from '../pdfText'

/** A file as Telegram describes it, not trusted. */
export type TelegramFile = { file_id?: string; file_name?: string; mime_type?: string; file_size?: number }

/** The parts of a message that carry a file. A photo comes in several sizes, the largest last. */
export type TelegramAttachments = { photo?: TelegramFile[]; document?: TelegramFile }

/** What the message will carry: one photo as a data URL, or one document. */
export type ReadAttachment = { images?: string[]; documenti?: Attachment[] }

/** Why a file cannot be used: the key of the sentence the bot answers with. */
export type FileProblem = 'tooBig' | 'unknownFile' | 'noText'

const TEXT_EXTENSIONS = ['txt', 'md', 'markdown', 'csv', 'json']
const PICTURE_TYPES = ['image/jpeg', 'image/png']

/**
 * The file of a message, if it has one.
 *
 * @param message - the message
 * @returns the largest photo or the document, with what it is
 */
export function fileOf(message: TelegramAttachments): { file: TelegramFile; photo: boolean } | null {
  const picture = message.photo?.at(-1)
  if (picture?.file_id) return { file: picture, photo: true }
  return message.document?.file_id ? { file: message.document, photo: false } : null
}

/**
 * Downloads a file and reads it.
 *
 * @param found - from `fileOf`
 * @param download - how to get the bytes from Telegram
 * @returns the attachment, or why it cannot be used
 * @throws if Telegram does not give the file
 */
export async function readTelegramFile(
  found: { file: TelegramFile; photo: boolean },
  download: (fileId: string) => Promise<Uint8Array>
): Promise<ReadAttachment | FileProblem> {
  const { file, photo } = found
  const name = oneLine(file.file_name, 120) || 'documento'
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  const type = photo ? 'image/jpeg' : (file.mime_type ?? '')
  const picture = PICTURE_TYPES.includes(type)
  const known =
    picture ||
    ext === 'pdf' ||
    OFFICE_EXTENSIONS.includes(ext) ||
    OLD_OFFICE_EXTENSIONS.includes(ext) ||
    TEXT_EXTENSIONS.includes(ext) ||
    type.startsWith('text/')
  if (!known) return 'unknownFile'
  if ((file.file_size ?? 0) > FILE_MAX) return 'tooBig'
  const bytes = await download(String(file.file_id))
  if (bytes.byteLength > FILE_MAX) return 'tooBig'
  if (picture) {
    const url = `data:${type};base64,${Buffer.from(bytes).toString('base64')}`
    return url.length > IMAGE_URL_MAX ? 'tooBig' : { images: [url] }
  }
  let raw = ''
  try {
    if (ext === 'pdf') raw = await pdfPlainText(bytes)
    else if (OFFICE_EXTENSIONS.includes(ext)) raw = await officeText(bytes, ext)
    else if (OLD_OFFICE_EXTENSIONS.includes(ext)) raw = await oldOfficeText(bytes, ext)
    else raw = new TextDecoder().decode(bytes)
  } catch {
    return 'noText'
  }
  const text = cleanDocumentText(raw)
  if (!text) return 'noText'
  return { documenti: [{ nome: name, testo: text.slice(0, DOCUMENT_MAX), tagliato: text.length > DOCUMENT_MAX }] }
}
