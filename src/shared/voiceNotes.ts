// Voice notes, such as those of WhatsApp: when they were sent, their order and the text they become. Logic only.
import type { Testi } from './lingue/index'
import type { SpokenTimes } from './spokenTimes'

/** What reading a recording gives: its words, or why there are none. `busy`: another one is being read. */
export type AudioAnswer =
  { text: string; times?: SpokenTimes } | { error: 'unsupported' | 'model-missing' | 'failed' | 'busy' }

/** Reading a voice note from any device. The window has `transcribeAudio`, which also takes long recordings. */
export type VoiceNotesApi = {
  /**
   * @param audio the bytes of the file, in base64
   * @param extension its extension, such as `opus`
   * @param locale a language code such as `it-IT`
   */
  trascriviVocale: (audio: string, extension: string, locale: string) => Promise<AudioAnswer>
}

/** Audio files that can become text. */
export const AUDIO_EXTENSIONS = ['m4a', 'mp3', 'wav', 'aac', 'aif', 'aiff', 'caf', 'mp4', 'opus', 'ogg', 'oga']

/** The names a group of voice notes takes, in every language. */
const GROUP_NAME = /^\d+ (?:vocali|voice notes)$/i

/**
 * Whether a file is a recording that can become text.
 *
 * @param file its name and its type, as the system gives them
 * @returns true for audio types and the usual audio extensions
 */
export function isRecording(file: { name: string; type: string }): boolean {
  return file.type.startsWith('audio/') || AUDIO_EXTENSIONS.includes(file.name.split('.').pop()?.toLowerCase() ?? '')
}

/**
 * Whether a name is that of a voice note, or of several read together.
 *
 * @param name the name of the attachment
 * @returns true for `.opus`, `.ogg` and `.oga`, and for the name of a group
 */
export const isVoiceNoteName = (name: string): boolean =>
  /\.(?:opus|ogg|oga)$/i.test(name.trim()) || GROUP_NAME.test(name.trim())

/** A voice note that has been read: `text` is null when it could not be. */
export type VoiceNote = { name: string; lastModified: number; text: string | null }

/** The day, and maybe the hour, inside the names WhatsApp gives. */
const NAMED = /(20\d\d)[-_.]?(\d\d)[-_.]?(\d\d)(?:\D{1,6}(\d{1,2})[.\-:_](\d\d)(?:[.\-:_](\d\d))?(?:\s*([AP])M)?)?/i

/**
 * When a voice note was sent, from its name; without a date there, when the file was saved.
 *
 * @param name the name of the file
 * @param lastModified when the file was last changed, in milliseconds
 * @returns the moment, and `time` false when only the day is known
 * @example voiceNoteMoment('PTT-20261222-WA0003.opus', 0) // midnight of 22 December, time: false
 */
export function voiceNoteMoment(name: string, lastModified: number): { at: number; time: boolean } {
  const found = NAMED.exec(name)
  if (found) {
    const [year, month, day] = found.slice(1, 4).map(Number)
    const time = found[4] !== undefined
    const half = found[7]?.toUpperCase()
    const hour = half ? (Number(found[4]) % 12) + (half === 'P' ? 12 : 0) : Number(found[4] ?? 0)
    const date = new Date(year, month - 1, day, hour, Number(found[5] ?? 0), Number(found[6] ?? 0))
    // An impossible date rolls over to another day: then the name was not saying a date.
    if (date.getMonth() === month - 1 && date.getDate() === day && hour < 24) return { at: date.getTime(), time }
  }
  return { at: lastModified, time: true }
}

/**
 * Puts voice notes in the order they were sent. Where a day has a note without its hour, that whole
 * day goes by name: WhatsApp numbers them.
 *
 * @param notes the notes, in any order
 * @returns a new list, from the oldest
 */
export function orderVoiceNotes<T extends { name: string; lastModified: number }>(notes: T[]): T[] {
  const dated = notes.map((note) => {
    const { at, time } = voiceNoteMoment(note.name, note.lastModified)
    return { note, at, time, day: new Date(at).setHours(0, 0, 0, 0) }
  })
  const byName = new Set(dated.filter(({ time }) => !time).map(({ day }) => day))
  return dated
    .sort((a, b) => {
      if (a.day !== b.day) return a.day - b.day
      const names = a.note.name.localeCompare(b.note.name, 'it', { numeric: true })
      return byName.has(a.day) ? names : a.at - b.at || names
    })
    .map(({ note }) => note)
}

/**
 * Writes the words of some voice notes one after the other, each under a line with its day, hour and name.
 *
 * @param notes the notes, in any order
 * @param words the texts of the interface for voice notes
 * @returns the text the model and the person read
 */
export function voiceNotesText(notes: VoiceNote[], words: Testi['allegati']['voiceNotes']): string {
  return orderVoiceNotes(notes)
    .map(({ name, lastModified, text }, index) => {
      const { at, time } = voiceNoteMoment(name, lastModified)
      const day = new Intl.DateTimeFormat(words.locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
      const hour = new Intl.DateTimeFormat(words.locale, { hour: '2-digit', minute: '2-digit' })
      const when = time ? `${day.format(at)}, ${hour.format(at)}` : day.format(at)
      const title = notes.length > 1 ? words.numbered(index + 1, notes.length) : words.one
      return `${title} · ${when} · ${name}\n${text ?? words.unread}`
    })
    .join('\n\n')
}

/**
 * Splits picked files into what becomes one attachment each: two or more recordings go together.
 *
 * @param files the files, in the order they were picked
 * @returns the groups; every group but that of the recordings holds one file
 */
export function groupRecordings<T extends { name: string; type: string }>(files: T[]): T[][] {
  const recordings = files.filter(isRecording)
  if (recordings.length < 2) return files.map((file) => [file])
  return files.flatMap((file) => (file === recordings[0] ? [recordings] : isRecording(file) ? [] : [[file]]))
}
