/**
 * The one copy of a meeting recording. The list plays this file; it never writes another.
 * ! Window only: the path stays on this computer and is not an operation.
 */
import { randomBytes } from 'crypto'
import { app, ipcMain } from 'electron'
import { mkdirSync } from 'fs'
import { readFile, realpath, stat, writeFile } from 'fs/promises'
import { join, sep } from 'path'
import { attachmentsOf } from '../shared/attachments'
import { AUDIO_MAX } from '../shared/limits'
import { isMeetingName } from '../shared/meetings'
import { getConversation } from './store'

/** Where meeting recordings are kept, next to the chats. */
function folder(): string {
  const path = join(app.getPath('userData'), 'meetings')
  mkdirSync(path, { recursive: true })
  return path
}

/**
 * A buffer that starts like a wav file and is not past the audio limit.
 *
 * @param data - what the window sent
 * @returns the bytes, or null
 */
function wavBytes(data: unknown): Buffer | null {
  const bytes = Buffer.isBuffer(data) ? data : data instanceof Uint8Array ? Buffer.from(data) : null
  if (!bytes) return null
  const riff = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
  if (!riff || bytes.length < 45 || bytes.length > AUDIO_MAX) return null
  return bytes
}

/**
 * Writes one recording. Called when the meeting stops, before the message keeps its text.
 *
 * @param data - the wav bytes
 * @returns the path, or null when the bytes are not a wav
 */
async function keepMeeting(data: unknown): Promise<string | null> {
  const bytes = wavBytes(data)
  if (!bytes) return null
  const path = join(folder(), `${randomBytes(8).toString('hex')}.wav`)
  await writeFile(path, bytes)
  return path
}

/**
 * The bytes of a meeting that is already on a message. Refuses a path outside the meetings folder.
 *
 * @param chatId - the chat
 * @param messageId - the message that holds the recording
 * @param index - which attachment
 * @returns the wav, or null when it is gone or is not a meeting
 */
async function readMeeting(chatId: unknown, messageId: unknown, index: unknown): Promise<Uint8Array | null> {
  const message = getConversation(String(chatId))?.messages.find((item) => item.id === String(messageId))
  const doc = attachmentsOf(message)[Number(index)]
  if (!doc?.originalPath || !isMeetingName(doc.nome)) return null
  let path = ''
  try {
    const root = await realpath(folder())
    path = await realpath(doc.originalPath)
    if (path !== root && !path.startsWith(`${root}${sep}`)) return null
    if ((await stat(path)).size > AUDIO_MAX) return null
  } catch {
    return null
  }
  return new Uint8Array(await readFile(path))
}

ipcMain.handle('meeting:keep', (_event, data: unknown) => keepMeeting(data))
ipcMain.handle('meeting:read', (_event, chatId: unknown, messageId: unknown, index: unknown) =>
  readMeeting(chatId, messageId, index)
)
