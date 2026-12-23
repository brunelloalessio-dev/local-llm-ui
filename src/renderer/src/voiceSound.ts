// The sound of voice notes, kept on this computer when the person asked to hear them again.
import { VOICE_DECODE_MAX } from '../../shared/limits'
import { orderVoiceNotes, type VoiceNote } from '../../shared/voiceNotes'
import type { SpokenTimes } from '../../shared/spokenTimes'
import { joinWavs, placedTimes } from '../../shared/voiceSound'
import { encodeWav } from '../../shared/wav'

/** The rate speech recognition wants, and the one the sound is kept at. */
const SPEECH_RATE = 16_000

/** A voice note that was read, with what is needed to hear it again. */
export type ReadNote = VoiceNote & { times?: SpokenTimes; file: File }

/** The recording kept, and where each sentence of the text starts in it. */
export type KeptSound = { originalPath: string; times: SpokenTimes }

/**
 * Turns any sound the page can play into plain WAV: whisper.cpp, on Windows, reads nothing else.
 *
 * @param bytes the bytes of the file
 * @returns the WAV file, or null when the page cannot play it either
 */
export async function toWav(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer> | null> {
  try {
    // The rate of the context is the rate the sound comes out at. A copy: decoding takes the bytes away.
    const sound = await new OfflineAudioContext(1, 1, SPEECH_RATE).decodeAudioData(bytes.slice().buffer)
    const channels = Array.from({ length: sound.numberOfChannels }, (_, index) => sound.getChannelData(index))
    const samples = Int16Array.from({ length: sound.length }, (_, at) => {
      const mean = channels.reduce((sum, channel) => sum + channel[at], 0) / channels.length
      return Math.round(Math.max(-1, Math.min(1, mean)) * 0x7fff)
    })
    return encodeWav([samples], SPEECH_RATE)
  } catch {
    return null
  }
}

/**
 * Keeps the sound of some voice notes as one recording, if this is wanted and there is something to click on.
 *
 * @param notes the notes that were read
 * @param text the text of the attachment they become
 * @returns where it is and the times, or nothing: the attachment is then only words, as without the setting
 */
export async function keptSound(notes: ReadNote[], text: string): Promise<KeptSound | undefined> {
  const store = window.lume.meetings
  if (!store || !notes.some(({ times }) => times) || !(await store.keepsVoice())) return
  const heard: { text: string; times?: SpokenTimes; seconds: number }[] = []
  const sounds: Uint8Array[] = []
  for (const note of orderVoiceNotes(notes)) {
    if (note.text === null) continue
    const sound =
      note.times && note.file.size <= VOICE_DECODE_MAX
        ? await toWav(new Uint8Array(await note.file.arrayBuffer()))
        : null
    // ! All of them or none: a sentence of a note left out would play the sound of the one before.
    if (!sound) return
    sounds.push(sound)
    // Two bytes a sample, after the header.
    heard.push({ text: note.text, times: note.times, seconds: (sound.length - 44) / 2 / SPEECH_RATE })
  }
  const times = placedTimes(text, heard)
  if (!times) return
  // A full disk must not lose the words too.
  const originalPath = await store.keepVoice(joinWavs(sounds, SPEECH_RATE)).catch(() => null)
  return originalPath ? { originalPath, times } : undefined
}
