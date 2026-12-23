/**
 * The one copy of a meeting recording. The list plays this file; it never writes another.
 * ! Window only: the path stays on this computer and is not an operation.
 */
import { randomBytes } from 'crypto'
import { ipcMain } from 'electron'
import { readFile, realpath, stat, writeFile } from 'fs/promises'
import { join, sep } from 'path'
import { attachmentsOf } from '../shared/attachments'
import { AUDIO_MAX } from '../shared/limits'
import { keepsSound, VOICE_FILE } from '../shared/meetings'
import { currentKey, isLocked } from './storage/dataKey'
import { recordingsFolder } from './storage/recordings'
import { areSealedBytes, sealBytes, unsealBytes } from './storage/sealing'
import { getConversation, getSettings } from './store'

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
 * Writes one recording, encrypted when the chats are. Called when the meeting stops, before the message
 * keeps its text.
 *
 * @param data - the wav bytes
 * @returns the path, or null when the bytes are not a wav or the chats wait for their phrase
 */
async function keepMeeting(data: unknown, start = ''): Promise<string | null> {
  const bytes = wavBytes(data)
  // ! Locked: there is no key, and a recording in clear would break the promise of the encryption.
  if (!bytes || isLocked()) return null
  const key = currentKey()
  const path = join(recordingsFolder(), `${start}${randomBytes(8).toString('hex')}.wav`)
  await writeFile(path, key ? sealBytes(bytes, key) : bytes)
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
  if (!doc?.originalPath || !keepsSound(doc.nome)) return null
  let path = ''
  try {
    const root = await realpath(recordingsFolder())
    path = await realpath(doc.originalPath)
    if (path !== root && !path.startsWith(`${root}${sep}`)) return null
    // The header of an encrypted file is a few dozen bytes past the limit of the sound.
    if ((await stat(path)).size > AUDIO_MAX + 100) return null
    const bytes = await readFile(path)
    const clear = areSealedBytes(bytes) ? unsealBytes(bytes, currentKey()) : bytes
    return clear && new Uint8Array(clear)
  } catch {
    return null
  }
}

ipcMain.handle('meeting:keep', (_event, data: unknown) => keepMeeting(data))
// The sound of voice notes, only when the person asked to hear them again.
ipcMain.handle('meeting:keeps-voice', () => getSettings().keepVoiceNotes && !isLocked())
ipcMain.handle('meeting:keep-voice', (_event, data: unknown) =>
  getSettings().keepVoiceNotes ? keepMeeting(data, VOICE_FILE) : null
)
ipcMain.handle('meeting:read', (_event, chatId: unknown, messageId: unknown, index: unknown) =>
  readMeeting(chatId, messageId, index)
)
