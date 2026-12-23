/**
 * Transcription of audio with whisper.cpp, for computers without Apple's speech recognition (Windows, older Macs).
 * The program and one model are in a folder, put there by the button of the Settings on Windows or by hand, and this
 * says what to run.
 * Logic only, with no Electron.
 */

/** Files the folder may hold, in the order they are looked for. */
const WHISPER_PROGRAMS = ['whisper-cli.exe', 'whisper-cli', 'main.exe', 'main']

/**
 * The program and the model among the names found in the folder.
 *
 * @param names - everything in the folder
 * @returns the two names, or null if one is missing
 * @example whisperFiles(['whisper-cli.exe', 'ggml-small.bin']) // { program: 'whisper-cli.exe', model: 'ggml-small.bin' }
 */
export function whisperFiles(names: string[]): { program: string; model: string } | null {
  const program = WHISPER_PROGRAMS.find((name) => names.includes(name))
  const model = names.filter((name) => /^ggml-.+\.bin$/.test(name)).sort()[0]
  return program && model ? { program, model } : null
}

/**
 * The arguments for one file. whisper.cpp reads WAV (16 kHz); any other sound is turned into it before (`main/soundWav.ts`).
 *
 * @param model - path of the model
 * @param file - path of the recording
 * @param language - a code such as `it-IT`
 * @returns the arguments, with no timestamps in the output
 */
export function whisperArguments(model: string, file: string, language: string): string[] {
  return ['-m', model, '-f', file, '-l', language.slice(0, 2).toLowerCase(), '-nt', '-np']
}
