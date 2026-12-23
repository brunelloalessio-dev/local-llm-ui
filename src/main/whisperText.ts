// Transcription of a recording with whisper.cpp, where Apple's speech recognition is not there.
import { app } from 'electron'
import { execFile } from 'child_process'
import { existsSync, readdirSync } from 'fs'
import { readFile, writeFile } from 'fs/promises'
import { join } from 'path'
import { AUDIO_TEXT_MAX } from '../shared/limits'
import { cutText } from '../shared/validate'
import { wavOf } from './soundWav'
import { whisperArguments, whisperFiles } from '../shared/whisper'

/** A long recording takes a while on a computer without a graphic card. */
const WHISPER_TIMEOUT_MS = 30 * 60_000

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
  return new Promise((resolve) =>
    execFile(
      join(folder, files.program),
      whisperArguments(join(folder, files.model), sound, locale),
      { timeout: WHISPER_TIMEOUT_MS, maxBuffer: 8_000_000 },
      (error, out) => resolve(error ? null : cutText(out.replace(/\s+/g, ' ').trim(), AUDIO_TEXT_MAX) || null)
    )
  )
}
