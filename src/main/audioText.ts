// Transcription of an audio file (a voice memo, a recording) with the speech recognition of the Mac.
import { ipcMain } from 'electron'
import { execFile } from 'child_process'
import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { AUDIO_MAX, VOICE_TEXT_MAX } from '../shared/limits'
import { cutText, isObject } from '../shared/validate'
import { nativeHelperPath } from './nativeHelper'
import { whisperTranscribe } from './whisperText'

/** A long recording takes a while: the helper reads faster than real time, so this is generous. */
const HELPER_TIMEOUT_MS = 20 * 60_000

/** What the window can ask: the helper's answer for a file, or why it could not. */
export type AudioResult = { text: string } | { error: 'unsupported' | 'model-missing' | 'failed' }

/**
 * Takes the last JSON line of the helper that carries a text or an error.
 *
 * @param stdout everything the helper printed
 * @returns the answer, `failed` when there is none
 */
export function parseAudioOutput(stdout: string): AudioResult {
  let found: AudioResult = { error: 'failed' }
  for (const line of stdout.split('\n')) {
    let message: unknown
    try {
      message = JSON.parse(line)
    } catch {
      continue
    }
    if (!isObject(message)) continue
    if (typeof message.text === 'string') found = { text: cutText(message.text, VOICE_TEXT_MAX) }
    else if (message.error === 'unsupported' || message.error === 'model-missing') found = { error: message.error }
  }
  return found
}

/**
 * Turns the words of an audio file into text, on this computer. Nothing leaves it.
 *
 * @param data the bytes of the file
 * @param extension the file's extension, such as `m4a`; only letters and digits are kept
 * @param locale a language code such as `it-IT`
 * @returns the text, or why it could not be read (no helper means Windows or an old Mac)
 */
export async function transcribeAudio(data: unknown, extension: unknown, locale: unknown): Promise<AudioResult> {
  const helper = nativeHelperPath('dictation-helper')
  if (!(data instanceof Uint8Array) || data.byteLength < 1 || data.byteLength > AUDIO_MAX) return { error: 'failed' }
  const language =
    typeof locale === 'string' && /^[a-z]{2,3}-[A-Z]{2}$/.test(locale)
      ? locale
      : typeof locale === 'string' && /^(?:en|fr|de|es)/i.test(locale)
        ? { en: 'en-US', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' }[locale.slice(0, 2).toLowerCase() as 'en']
        : 'it-IT'
  const suffix = typeof extension === 'string' ? extension.replace(/[^a-z0-9]/gi, '').slice(0, 5) : ''
  const dir = await mkdtemp(join(tmpdir(), 'fioca-audio-'))
  try {
    const path = join(dir, `audio.${suffix || 'm4a'}`)
    await writeFile(path, data)
    if (!helper) {
      // No Apple speech recognition here: whisper.cpp, if the person has set it up.
      const text = await whisperTranscribe(path, language)
      return text ? { text } : { error: 'unsupported' }
    }
    const stdout = await new Promise<string>((resolve) =>
      execFile(
        helper,
        ['transcribe', language, path],
        { timeout: HELPER_TIMEOUT_MS, maxBuffer: 4_000_000 },
        (error, out) => resolve(error ? '' : out)
      )
    )
    const answer = parseAudioOutput(stdout)
    if ('error' in answer && answer.error === 'unsupported') {
      // An old macOS has the helper but not the recognition: whisper.cpp may still be set up.
      const text = await whisperTranscribe(path, language)
      if (text) return { text }
    }
    return answer
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

// Only the window asks: never in `operations.ts`, so no other device can send audio to read.
ipcMain.handle('audio:transcribe', (_event, data: unknown, extension: unknown, locale: unknown) =>
  transcribeAudio(data, extension, locale)
)
