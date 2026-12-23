// A photo or a file sent to the Telegram bot, turned into what a chat message carries.
import { FILE_MAX, IMAGE_URL_MAX, VOICE_NOTE_MAX } from '../../shared/limits'
import { oneLine } from '../../shared/validate'
import { AUDIO_EXTENSIONS, type AudioAnswer } from '../../shared/voiceNotes'
import type { readVoiceNote } from '../audioText'
import { isReadable, readDocument, type ReadAttachment } from '../receivedFile'

/** A file as Telegram describes it, not trusted. */
export type TelegramFile = { file_id?: string; file_name?: string; mime_type?: string; file_size?: number }

/** The parts of a message that carry a file. A photo comes in several sizes, the largest last. */
export type TelegramAttachments = {
  photo?: TelegramFile[]
  document?: TelegramFile
  voice?: TelegramFile
  audio?: TelegramFile
}

/** Why a file cannot be used: the key of the sentence the bot answers with. */
export type FileProblem = 'tooBig' | 'unknownFile' | 'noText'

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
  if (!picture && !isReadable(ext) && !type.startsWith('text/')) return 'unknownFile'
  if ((file.file_size ?? 0) > FILE_MAX) return 'tooBig'
  const bytes = await download(String(file.file_id))
  if (bytes.byteLength > FILE_MAX) return 'tooBig'
  if (picture) {
    const url = `data:${type};base64,${Buffer.from(bytes).toString('base64')}`
    return url.length > IMAGE_URL_MAX ? 'tooBig' : { images: [url] }
  }
  return (await readDocument(bytes, ext, name)) ?? 'noText'
}

/**
 * Downloads a voice note and turns it into its words, on this computer.
 *
 * @param file - the voice note
 * @param download - how to get the bytes from Telegram
 * @param listen - the reader
 * @param locale - the language it is expected in
 * @returns the words, or why there are none
 * @throws if Telegram does not give the file
 */
export async function readTelegramVoice(
  file: TelegramFile,
  download: (fileId: string) => Promise<Uint8Array>,
  listen: typeof readVoiceNote,
  locale: string
): Promise<AudioAnswer | 'tooBig'> {
  if ((file.file_size ?? 0) > VOICE_NOTE_MAX) return 'tooBig'
  const bytes = await download(String(file.file_id))
  if (bytes.byteLength > VOICE_NOTE_MAX) return 'tooBig'
  const ext = oneLine(file.file_name, 120).split('.').pop()?.toLowerCase() ?? ''
  // What is recorded in Telegram has no name, and is always this kind.
  return listen(bytes, AUDIO_EXTENSIONS.includes(ext) ? ext : 'ogg', locale)
}
