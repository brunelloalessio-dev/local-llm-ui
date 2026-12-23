/**
 * The sound of voice notes kept to be heard again: several notes become one recording, and where each sentence starts
 * is moved to its place in the text of the attachment and in that recording. Logic only.
 */
import type { SpokenTimes } from './spokenTimes'
import { encodeWav } from './wav'

/** A note as it goes in the recording: its words, their times, and how long it sounds. */
export type HeardNote = { text: string; times?: SpokenTimes; seconds: number }

/**
 * Where the sentences of the whole text start in the joined recording.
 *
 * @param text - the text of the attachment, with a heading above each note
 * @param notes - the notes whose sound is in the recording, in its order
 * @returns the times, or undefined when no sentence has one
 */
export function placedTimes(text: string, notes: HeardNote[]): SpokenTimes | undefined {
  const all: SpokenTimes = []
  let from = 0
  let before = 0
  for (const note of notes) {
    const words = note.text.trim()
    const at = words ? text.indexOf(words, from) : -1
    if (at >= 0) {
      const lead = note.text.indexOf(words)
      for (const [place, second] of note.times ?? []) all.push([at + Math.max(0, place - lead), before + second])
      from = at + words.length
    }
    before += note.seconds
  }
  return all.length ? all : undefined
}

/** The bytes before the sound in a file written by `encodeWav`. */
const HEADER = 44

/**
 * Puts some recordings one after the other.
 *
 * @param files - mono 16-bit WAV files, as `encodeWav` writes them, all at the same rate
 * @param rate - that rate
 * @returns one WAV file
 */
export function joinWavs(files: Uint8Array[], rate: number): Uint8Array<ArrayBuffer> {
  return encodeWav(
    files.map((file) => new Int16Array(file.slice(HEADER).buffer)),
    rate
  )
}
