// Turns recordings and voice notes into text, from the window or from another device.
import { keptSound, toWav, type KeptSound, type ReadNote } from './voiceSound'
import { AUDIO_MAX, VOICE_DECODE_MAX, VOICE_NOTE_MAX, VOICE_NOTES_MAX } from '../../shared/limits'
import type { Testi } from '../../shared/lingue/index'
import {
  groupRecordings,
  isRecording,
  isVoiceNoteName,
  voiceNotesText,
  type AudioAnswer
} from '../../shared/voiceNotes'
import type { SpokenTimes } from '../../shared/spokenTimes'

/** How often, and how many times, a phone asks again while the computer reads the voice note of another device. */
const BUSY_WAIT_MS = 3000
const BUSY_TRIES = 40

/**
 * Writes the bytes in base64, a piece at a time: a whole recording is too long for one call.
 *
 * @param bytes the bytes
 * @returns the text to put in a request
 */
function toBase64(bytes: Uint8Array): string {
  let letters = ''
  for (let at = 0; at < bytes.length; at += 0x8000) letters += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
  return btoa(letters)
}

/**
 * Asks the computer for the words of a recording: the window hands it over whole, another device sends it.
 *
 * @param bytes the bytes of the file
 * @param extension its extension, in lower case
 * @param texts error messages in the user's language
 * @returns the answer of the computer
 * @throws If it is too long to be sent from a phone.
 */
async function askComputer(bytes: Uint8Array, extension: string, texts: Testi['allegati']): Promise<AudioAnswer> {
  const locale = navigator.language || 'it-IT'
  if (window.lume.transcribeAudio) return window.lume.transcribeAudio(bytes, extension, locale)
  if (bytes.length > VOICE_NOTE_MAX) throw new Error(texts.voiceNotes.tooLong)
  const sound = toBase64(bytes)
  // Another device may be having one read: it takes a few seconds, so this one waits its turn.
  for (let tries = 0; ; tries += 1) {
    const answer = await window.lume.trascriviVocale(sound, extension, locale)
    if (!('error' in answer) || answer.error !== 'busy' || tries >= BUSY_TRIES) return answer
    await new Promise((resolve) => setTimeout(resolve, BUSY_WAIT_MS))
  }
}

/**
 * The words of one recording. Where the computer cannot open the file, it gets the same sound as WAV.
 *
 * @param file the recording
 * @param texts error messages in the user's language
 * @returns the words, and on the Mac where each sentence starts
 * @throws If this computer cannot transcribe, or the file cannot be read.
 */
async function audioText(file: File, texts: Testi['allegati']): Promise<{ text: string; times?: SpokenTimes }> {
  if (file.size > AUDIO_MAX) throw new Error(texts.audioIlleggibile)
  let bytes = new Uint8Array(await file.arrayBuffer())
  let extension = file.name.split('.').pop()?.toLowerCase() || ''
  // Another device sends a voice note as WAV: the computer keeps that sound, to play it from the text.
  if (!window.lume.transcribeAudio && isVoiceNoteName(file.name) && bytes.length <= VOICE_DECODE_MAX) {
    const plain = await toWav(bytes)
    if (plain && plain.length <= VOICE_NOTE_MAX) [bytes, extension] = [plain, 'wav']
  }
  let answer = await askComputer(bytes, extension, texts)
  if ('error' in answer && answer.error === 'unsupported' && extension !== 'wav' && bytes.length <= VOICE_DECODE_MAX) {
    const plain = await toWav(bytes)
    if (plain) answer = await askComputer(plain, 'wav', texts)
  }
  if ('text' in answer) return answer
  throw new Error(answer.error === 'busy' ? texts.voiceNotes.busy : texts.audioIlleggibile)
}

/**
 * The attachment that some recordings become. A voice note says its day and hour above its words, and
 * several files are read one after the other into one text, from the oldest.
 *
 * @param files the recordings, one or more
 * @param texts texts in the user's language
 * @returns the name and the text of the attachment
 * @throws If none can be read, or they are too many.
 */
export async function recordingsText(
  files: File[],
  texts: Testi['allegati']
): Promise<{ name: string; text: string; times?: SpokenTimes; originalPath?: KeptSound['originalPath'] }> {
  const [first] = files
  if (files.length === 1 && !isVoiceNoteName(first.name))
    return { name: first.name, ...(await audioText(first, texts)) }
  if (files.length > VOICE_NOTES_MAX) throw new Error(texts.voiceNotes.tooMany(VOICE_NOTES_MAX))
  const notes: ReadNote[] = []
  let problem: unknown
  for (const file of files) {
    const { name, lastModified } = file
    try {
      const read = await audioText(file, texts)
      // The times are those of the text as read: `placedTimes` allows for the spaces taken off.
      notes.push({ name, lastModified, file, text: read.text.trim() ? read.text : null, times: read.times })
    } catch (error) {
      // Still busy after the wait, or too long: the person has to know, not to find a note missing.
      if (error instanceof Error && [texts.voiceNotes.busy, texts.voiceNotes.tooLong].includes(error.message))
        throw error
      problem = error
      notes.push({ name, lastModified, file, text: null })
    }
  }
  if (notes.every(({ text }) => text === null)) throw problem ?? new Error(texts.senzaTesto)
  const text = voiceNotesText(
    notes.map((note) => ({ ...note, text: note.text?.trim() ?? null })),
    texts.voiceNotes
  )
  const name = files.length > 1 ? texts.voiceNotes.group(files.length) : first.name
  return { name, text, ...(await keptSound(notes, text)) }
}

/**
 * Whether some picked files leave the usual request about a recording in an empty message. Voice notes
 * do not: their words are there to be read, and a button under them asks for the summary.
 *
 * @param files the files picked together
 * @returns true when there is a recording on its own that is not a voice note
 */
export const asksSummary = (files: File[]): boolean =>
  groupRecordings(files).some(([file, more]) => !more && isRecording(file) && !isVoiceNoteName(file.name))
