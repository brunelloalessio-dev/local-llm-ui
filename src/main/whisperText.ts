// Transcription of a recording with whisper.cpp, where Apple's speech recognition is not there.
import { app } from 'electron'
import { execFile } from 'child_process'
import { existsSync, readdirSync } from 'fs'
import { join } from 'path'
import { VOICE_TEXT_MAX } from '../shared/limits'
import { cutText } from '../shared/validate'
import { whisperArguments, whisperFiles } from '../shared/whisper'

/** A long recording takes a while on a computer without a graphic card. */
const WHISPER_TIMEOUT_MS = 30 * 60_000

/** @returns the folder where the person puts the program and the model */
export const whisperFolder = (): string => join(app.getPath('userData'), 'whisper')

/**
 * Transcribes a WAV file with whisper.cpp, if the person has put the program and a model in the folder.
 * ! Nothing is downloaded or installed here: running a program fetched by the app is not something to do silently.
 *
 * @param path - the recording, WAV
 * @param locale - a code such as `it-IT`
 * @returns the text, or null when whisper.cpp is not set up or fails
 */
export async function whisperTranscribe(path: string, locale: string): Promise<string | null> {
  const folder = whisperFolder()
  if (!existsSync(folder) || !/\.wav$/i.test(path)) return null
  const files = whisperFiles(readdirSync(folder))
  if (!files) return null
  return new Promise((resolve) =>
    execFile(
      join(folder, files.program),
      whisperArguments(join(folder, files.model), path, locale),
      { timeout: WHISPER_TIMEOUT_MS, maxBuffer: 8_000_000 },
      (error, out) => resolve(error ? null : cutText(out.replace(/\s+/g, ' ').trim(), VOICE_TEXT_MAX) || null)
    )
  )
}
