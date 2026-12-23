/**
 * What «Scarica» gets for reading voice notes and meetings on Windows: whisper.cpp and one model, both under the MIT
 * licence. ! Fixed addresses and fixed fingerprints: a file that is not the one that was tried is thrown away. Logic only.
 */

/** A file to download, how big it is, and its SHA-256. */
export type WhisperFile = { url: string; bytes: number; sha256: string }

/** The program for Windows at 64 bits, from the build `b5907` of 20 November 2026. */
export const WHISPER_PROGRAM: WhisperFile = {
  url: 'https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip',
  bytes: 9_168_428,
  sha256: 'ecca07b277d943e9b9f4712856a144b857271a6b333104e511e1988e80db582b'
}
/** The model: «small» made lighter, which understands Italian well without a graphic card. */
export const WHISPER_MODEL: WhisperFile & { name: string } = {
  name: 'ggml-small-q5_1.bin',
  url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-small-q5_1.bin',
  bytes: 190_085_487,
  sha256: 'ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb'
}

/** The list of what was put there by the button, so that «Remove» touches nothing else. */
export const WHISPER_LIST = 'fioca-files.json'

/**
 * The file of the zip to keep, by its plain name. The rest (other programs, tests) is not even written.
 *
 * @param entry - its name in the zip, such as `Release/whisper.dll`
 * @returns the name it gets in the folder, or null to leave it out
 */
export function keptEntry(entry: string): string | null {
  const name = entry.split('/').pop() ?? ''
  return /^(?:whisper-cli\.exe|whisper\.dll|ggml(?:-[a-z0-9]+)*\.dll)$/.test(name) ? name : null
}

/** Whether it is there, was put there by the button (so it can be removed), or is coming; `part` is how much arrived, from 0 to 1. */
export type WhisperState = { installed: boolean; removable: boolean; installing: boolean; part: number; error?: string }

/** Only the window, and only on Windows. */
export type WhisperApi = {
  whisper?: {
    state: () => Promise<WhisperState>
    install: () => Promise<WhisperState>
    remove: () => Promise<WhisperState>
  }
}
