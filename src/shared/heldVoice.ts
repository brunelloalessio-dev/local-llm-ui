/**
 * The voice notes of another device: their sound waits on the computer, and is given back to the message
 * whose attachment holds their words. Logic only.
 */
import { TESTI } from './lingue/index'
import type { SpokenTimes } from './spokenTimes'
import { AUDIO_EXTENSIONS } from './voiceNotes'
import { placedTimes } from './voiceSound'

/** A note read for another device: its words as read, their times and its sound, a WAV file. */
export type HeldNote = { text: string; times: SpokenTimes; sound: Uint8Array }

/** The rate the sound of a voice note is kept at. */
export const HELD_RATE = 16_000

/** The bytes before the sound in a file written by `encodeWav`. */
const HEADER = 44

/**
 * Whether some bytes are a WAV as the page writes it, the only one that can be joined to others.
 *
 * @param bytes the file
 * @returns true for mono, 16 bits, at `HELD_RATE`
 */
export function isJoinable(bytes: Uint8Array): boolean {
  // Two bytes a sample: half of one would make the joining fail.
  if (bytes.length <= HEADER || (bytes.length - HEADER) % 2) return false
  const view = new DataView(bytes.buffer, bytes.byteOffset, HEADER)
  const tag = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4))
  return (
    tag(0) === 'RIFF' &&
    tag(8) === 'WAVE' &&
    tag(36) === 'data' &&
    view.getUint16(22, true) === 1 &&
    view.getUint32(24, true) === HELD_RATE &&
    view.getUint16(34, true) === 16
  )
}

/** The line above each note: its title, when it was sent and the name of its file. */
const HEADING = new RegExp(` · .*\\.(?:${AUDIO_EXTENSIONS.join('|')})$`, 'i')

/**
 * Finds the held notes an attachment is made of.
 * ! All of them or none: a note whose sound is missing would play the sound of the one before. So what is left
 *   of the text once the words found are taken away must be only headings and notes that could not be read.
 *
 * @param text the text of the attachment
 * @param held the notes waiting, the newest last
 * @returns the notes in the order of the text and where their sentences start, or null
 */
export function heardIn(text: string, held: HeldNote[]): { notes: HeldNote[]; times: SpokenTimes } | null {
  const notes: HeldNote[] = []
  let rest = ''
  let from = 0
  for (;;) {
    let found: { at: number; length: number; note: HeldNote } | undefined
    for (const note of [...held].reverse()) {
      const words = note.text.trim()
      if (!words || notes.includes(note)) continue
      // A whole block: a short note must not be found inside the words of another.
      let at = text.indexOf(`\n${words}`, from)
      while (at >= 0 && !/^(?:$|\n\n)/.test(text.slice(at + 1 + words.length, at + 3 + words.length)))
        at = text.indexOf(`\n${words}`, at + 1)
      if (at < 0) continue
      if (!found || at < found.at || (at === found.at && words.length > found.length))
        found = { at, length: words.length, note }
    }
    if (!found) break
    rest += `${text.slice(from, found.at)}\n`
    from = found.at + 1 + found.length
    notes.push(found.note)
  }
  rest += text.slice(from)
  const unread = Object.values(TESTI).map((words) => words.allegati.voiceNotes.unread)
  const onlyHeadings = rest
    .split('\n')
    .every((line) => !line.trim() || HEADING.test(line) || unread.includes(line.trim()))
  if (!notes.length || !onlyHeadings) return null
  const times = placedTimes(
    text,
    // Two bytes a sample, after the header.
    notes.map((note) => ({ ...note, seconds: (note.sound.length - HEADER) / 2 / HELD_RATE }))
  )
  return times ? { notes, times } : null
}
