// Transcription of a recording with whisper.cpp, where Apple's speech recognition is not there.
import { app } from 'electron'
import { execFile } from 'child_process'
import { existsSync, readdirSync } from 'fs'
import { readFile, stat, writeFile } from 'fs/promises'
import { join } from 'path'
import { AUDIO_TEXT_MAX, WHISPER_RATE } from '../shared/limits'
import { cutText } from '../shared/validate'
import { wavOf } from './soundWav'
import { whisperArguments, whisperFiles } from '../shared/whisper'

/** A long recording takes a while on a computer without a graphic card: three times its length, and never too little. */
const WHISPER_TIMEOUT_MS = 30 * 60_000
const WHISPER_TIMES_LENGTH = 3

/** How many recordings are being read. */
let running = 0
/** @returns whether the program is reading something now */
export const whisperBusy = (): boolean => running > 0

/** @returns the folder of the program and the model, downloaded by the button or put there by hand */
export const whisperFolder = (): string => join(app.getPath('userData'), 'whisper')

/** @returns whether the program and a model are there */
export const whisperReady = (): boolean =>
  existsSync(whisperFolder()) && whisperFiles(readdirSync(whisperFolder())) !== null

/**
 * Transcribes a recording with whisper.cpp, if the program and a model are in the folder. Any other sound is turned into
 * WAV first, which is all the program reads.
 * ! Nothing is downloaded here: that is a button of the Settings (`whisperInstall.ts`).
 *
 * @param path - the recording
 * @param locale - a code such as `it-IT`
 * @returns the text, or null when whisper.cpp is not set up or fails
 */
export async function whisperTranscribe(path: string, locale: string): Promise<string | null> {
  const folder = whisperFolder()
  if (!existsSync(folder)) return null
  const files = whisperFiles(readdirSync(folder))
  if (!files) return null
  let sound = path
  if (!/\.wav$/i.test(path)) {
    const wav = await wavOf(await readFile(path))
    if (!wav) return null
    // Beside the recording, in the folder the caller throws away.
    sound = `${path}.wav`
    await writeFile(sound, wav)
  }
  // Two bytes a sample: how long the sound is tells how long to wait.
  const length = ((await stat(sound)).size / 2 / WHISPER_RATE) * 1000
  running += 1
  try {
    return await new Promise<string | null>((resolve) =>
      execFile(
        join(folder, files.program),
        whisperArguments(join(folder, files.model), sound, locale),
        { timeout: Math.max(WHISPER_TIMEOUT_MS, length * WHISPER_TIMES_LENGTH), maxBuffer: 8_000_000 },
        (error, out) => resolve(error ? null : cutText(out.replace(/\s+/g, ' ').trim(), AUDIO_TEXT_MAX) || null)
      )
    )
  } finally {
    running -= 1
  }
}

/** @returns whether the program starts on this computer: it is only asked for its help */
export const whisperStarts = (): Promise<boolean> =>
  new Promise((resolve) => {
    const files = existsSync(whisperFolder()) ? whisperFiles(readdirSync(whisperFolder())) : null
    if (!files) return resolve(false)
    // ! Windows says a missing library with a very large exit code; a program that starts answers 0 or 1.
    execFile(join(whisperFolder(), files.program), ['--help'], { timeout: 30_000 }, (error) =>
      resolve(!error || error.code === 1)
    )
  })
