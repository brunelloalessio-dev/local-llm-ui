// The sound of the voice notes sent by a phone or another computer, until the message with their words arrives.
import { randomBytes } from 'crypto'
import { writeFileSync } from 'fs'
import { join } from 'path'
import { heardIn, HELD_RATE, isJoinable, type HeldNote } from '../../shared/heldVoice'
import { VOICE_HELD_BYTES_MAX, VOICE_NOTE_MAX } from '../../shared/limits'
import { VOICE_FILE } from '../../shared/meetings'
import type { Attachment } from '../../shared/types'
import { boundedText } from '../../shared/validate'
import { isVoiceNoteName, type AudioAnswer } from '../../shared/voiceNotes'
import { joinWavs } from '../../shared/voiceSound'
import { getSettings } from '../store'
import { currentKey, isLocked } from './dataKey'
import { recordingsFolder } from './recordings'
import { sealBytes } from './sealing'

/** The notes waiting, the newest last. ! In memory only: after a restart the message keeps just its words. */
const held: HeldNote[] = []

/** @returns whether the person asked to hear voice notes again, and they can be kept now */
const wanted = (): boolean => getSettings().keepVoiceNotes && !isLocked()

/**
 * Keeps the sound of a voice note just read for another device, when it is wanted. The oldest ones go
 * once they take too much memory.
 *
 * @param audio the file in base64, as the device sent it
 * @param answer what reading it gave
 * @returns the same answer: the device gets no path and nothing to listen to
 */
export function holdHeard(audio: unknown, answer: AudioAnswer): AudioAnswer {
  // An answer with words means the reader has already checked the base64.
  if (!('text' in answer) || !answer.times?.length || !wanted()) return answer
  const sound = new Uint8Array(Buffer.from(boundedText(audio, Math.ceil(VOICE_NOTE_MAX / 3) * 4), 'base64'))
  if (!isJoinable(sound)) return answer
  held.push({ text: answer.text, times: answer.times, sound })
  let size = held.reduce((sum, note) => sum + note.sound.length, 0)
  while (size > VOICE_HELD_BYTES_MAX) size -= held.shift()?.sound.length ?? size
  return answer
}

/**
 * Writes the recording of the notes an attachment is made of, one after the other.
 *
 * @param doc the attachment
 * @returns it with its recording and times, or as it was
 */
function heard(doc: Attachment): Attachment {
  if (doc.originalPath || !isVoiceNoteName(doc.nome)) return doc
  const found = heardIn(doc.testo, held)
  if (!found) return doc
  const bytes = Buffer.from(
    joinWavs(
      found.notes.map((note) => note.sound),
      HELD_RATE
    )
  )
  const key = currentKey()
  const path = join(recordingsFolder(), `${VOICE_FILE}${randomBytes(8).toString('hex')}.wav`)
  try {
    writeFileSync(path, key ? sealBytes(bytes, key) : bytes)
  } catch (error) {
    // A full disk must not lose the words too.
    console.error('Keeping a voice note failed:', error instanceof Error ? error.message : error)
    return doc
  }
  for (const note of found.notes) held.splice(held.indexOf(note), 1)
  return { ...doc, originalPath: path, times: found.times }
}

/**
 * Gives a message from another device the sound of its voice notes.
 * ! The path is made here, never taken from the request.
 *
 * @param documents the attachments of the new message
 * @returns them, with the recording where all its notes were waiting
 */
export function withHeldVoice(documents: Attachment[]): Attachment[] {
  return wanted() && held.length ? documents.map(heard) : documents
}
