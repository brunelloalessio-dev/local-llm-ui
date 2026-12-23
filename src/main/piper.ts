// Piper: a more natural voice for «Read aloud» in the computer's window. A separate program (GPL-3.0),
// downloaded only when the person asks, into a folder of its own, and never shipped with Fioca: so the
// rule on permissive licences, which is about the libraries inside the app, does not reach it.
// The voices are public: Italian «paola» (CC0) and English «ljspeech» (public domain).
import { app, ipcMain, type WebContents } from 'electron'
import { spawn, type ChildProcess } from 'child_process'
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import type { Lingua } from '../shared/lingue/index'
import type { PiperState } from '../shared/voiceApi'
import { SPEECH_PIECE_MAX, SPEECH_PIECES_MAX } from '../shared/limits'
import { cutText, isObject } from '../shared/validate'
import { computerTexts } from './language'
import { isVersionEnough } from '../shared/python'
import { defaultPython } from './paths'
import { run, systemPython } from './setup'
import { getSettings } from './store'

/** The version installed: pinned, so a new release does not change what was tried. */
const PIPER_VERSION = '1.9.1'

/** The commit of the public list of voices that was tried: a later change of the list does not reach here. */
const VOICES_COMMIT = '58a8b9408e89ae616f72cdef2df05ebce43aa58d'

/** The voice of each language, as named in the public list of Piper voices. */
const VOICES: Record<Lingua, { name: string; path: string }> = {
  it: { name: 'it_IT-paola-medium', path: 'it/it_IT/paola/medium' },
  en: { name: 'en_US-ljspeech-medium', path: 'en/en_US/ljspeech/medium' }
}

/** Where everything of Piper lives: removing this folder removes it. */
const folder = (): string => join(app.getPath('userData'), 'piper')
/** Path of the Python executable inside Piper's own environment. */
const python = (): string =>
  process.platform === 'win32'
    ? join(folder(), 'venv', 'Scripts', 'python.exe')
    : join(folder(), 'venv', 'bin', 'python')
/** Path of the voice file for a language. */
const voiceFile = (language: Lingua): string => join(folder(), 'voices', `${VOICES[language].name}.onnx`)

let installing = false
let lastError = ''

/**
 * Whether Piper and both voices are on disk.
 *
 * @returns the state, with the last installation error if any
 */
export function piperState(): PiperState {
  const installed =
    existsSync(python()) && (Object.keys(VOICES) as Lingua[]).every((lang) => existsSync(voiceFile(lang)))
  return { installed, installing, ...(lastError ? { error: lastError } : {}) }
}

/**
 * Downloads one voice and its settings, through a temporary name so that a broken download is never used.
 *
 * @param language - which voice
 */
async function downloadVoice(language: Lingua): Promise<void> {
  const { name, path } = VOICES[language]
  mkdirSync(join(folder(), 'voices'), { recursive: true })
  for (const ending of ['.onnx', '.onnx.json']) {
    const target = join(folder(), 'voices', `${name}${ending}`)
    if (existsSync(target)) continue
    const response = await fetch(
      `https://huggingface.co/rhasspy/piper-voices/resolve/${VOICES_COMMIT}/${path}/${name}${ending}`,
      {
        signal: AbortSignal.timeout(600_000)
      }
    )
    if (!response.ok) throw new Error(`${response.status}`)
    writeFileSync(`${target}.part`, Buffer.from(await response.arrayBuffer()))
    renameSync(`${target}.part`, target)
  }
}

/**
 * The Python that makes Piper's environment: first the one Fioca already uses for web search, which is
 * often the only recent one on a Mac, then those of the system.
 *
 * @returns command and leading arguments, or null when none is recent enough
 */
async function basePython(): Promise<[string, string[]] | null> {
  for (const file of [getSettings().pythonPath, defaultPython()]) {
    if (!file || !existsSync(file)) continue
    const version = await run(file, ['-c', 'import sys; print("%d.%d" % sys.version_info[:2])'])
    if (version.ok && isVersionEnough(version.uscita)) return [file, []]
  }
  return systemPython()
}

/**
 * Installs Piper in its own Python environment and downloads the voices. Asked by a button in the
 * Settings, only from the window.
 *
 * @returns the state after it
 */
export async function installPiper(): Promise<PiperState> {
  if (installing) return piperState()
  installing = true
  lastError = ''
  const words = computerTexts().voice
  try {
    if (!existsSync(python())) {
      const system = await basePython()
      if (!system) throw new Error(words.noPython)
      const created = await run(system[0], [...system[1], '-m', 'venv', join(folder(), 'venv')], 180_000)
      if (!created.ok) throw new Error(words.failed)
    }
    const installed = await run(python(), ['-m', 'pip', 'install', `piper-tts==${PIPER_VERSION}`], 900_000)
    if (!installed.ok) throw new Error(words.failed)
    for (const language of Object.keys(VOICES) as Lingua[]) await downloadVoice(language)
  } catch (error) {
    lastError = error instanceof Error && error.message.length > 3 ? error.message : words.failed
  } finally {
    installing = false
  }
  return piperState()
}

/**
 * The file Piper says it wrote, from one line of its log.
 *
 * @param line - one line of what Piper prints
 * @returns the path of the WAV, or null for any other line
 * @example writtenFile('INFO:__main__:Wrote /tmp/x/1.wav') // '/tmp/x/1.wav'
 */
export function writtenFile(line: string): string | null {
  return /Wrote (.+\.wav)\s*$/.exec(line)?.[1] ?? null
}

/** The reading in progress: Piper writing the pieces, and the player of the current one. */
let reading: { piper: ChildProcess; player: ChildProcess | null; stopped: boolean; dir: string } | null = null

/**
 * Plays one WAV file and waits for its end. The Mac has `afplay`; Windows plays it through PowerShell.
 *
 * @param file - the WAV
 * @returns the player, and the promise of its end
 */
function play(file: string): { player: ChildProcess; ended: Promise<void> } {
  const player =
    process.platform === 'darwin'
      ? spawn('afplay', [file])
      : spawn(
          'powershell',
          ['-NoProfile', '-Command', `(New-Object Media.SoundPlayer '${file.replace(/'/g, "''")}').PlaySync()`],
          { windowsHide: true }
        )
  // A player that cannot start ends at once: the reading goes on with the next piece.
  return {
    player,
    ended: new Promise((resolve) => {
      player.on('close', () => resolve())
      player.on('error', () => resolve())
    })
  }
}

/**
 * Removes Piper and its voices from this computer, after stopping a reading.
 *
 * @returns the state after it
 */
export function removePiper(): PiperState {
  stopPiper()
  if (!installing) rmSync(folder(), { recursive: true, force: true })
  lastError = ''
  return piperState()
}

/** Stops the reading in progress, if any, and removes its files. */
export function stopPiper(): void {
  if (!reading) return
  const current = reading
  reading = null
  current.stopped = true
  current.piper.kill()
  current.player?.kill()
  rmSync(current.dir, { recursive: true, force: true })
}

/**
 * Reads pieces of text aloud with Piper: it writes one file per piece, and each is played as soon as
 * it is ready, while the next ones are written. A new reading stops the previous one.
 *
 * @param pieces - the text, already cleaned and cut by the screen
 * @param language - the voice to use
 * @param options.speed - 1 is the voice as it is, 2 twice as fast
 * @param options.onPiece - hears which piece is about to be played
 * @returns true when the reading ended or was stopped, false when Piper is not there or wrote nothing, and the screen must use its own voice
 */
export async function readWithPiper(
  pieces: string[],
  language: Lingua,
  options: { speed?: number; onPiece?: (index: number) => void } = {}
): Promise<boolean> {
  stopPiper()
  if (!piperState().installed || pieces.length === 0) return false
  const dir = mkdtempSync(join(tmpdir(), 'fioca-voce-'))
  // The length of each sound: the voice goes faster without a higher pitch.
  const length = String(1 / (options.speed ?? 1))
  const piper = spawn(python(), ['-I', '-m', 'piper', '-m', voiceFile(language), '-d', dir, '--length-scale', length], {
    windowsHide: true
  })
  const mine = { piper, player: null as ChildProcess | null, stopped: false, dir }
  reading = mine
  const ready: string[] = []
  /** Wakes the queue loop; replaced while a loop is waiting. */
  let wake = () => {}
  let written = false
  // ! Piper says each file it wrote, in order: the names alone do not sort across seconds.
  let log = ''
  piper.stderr?.on('data', (chunk) => {
    log += String(chunk)
    const lines = log.split('\n')
    log = lines.pop() ?? ''
    for (const line of lines) {
      const file = writtenFile(line)
      if (file) ready.push(file)
    }
    wake()
  })
  piper.on('error', () => {
    written = true
    wake()
  })
  piper.on('close', () => {
    const file = writtenFile(log)
    if (file) ready.push(file)
    written = true
    wake()
  })
  piper.stdin?.end(pieces.map((piece) => piece.replace(/\s+/g, ' ')).join('\n') + '\n')
  let played = 0
  while (!mine.stopped) {
    const next = ready.shift()
    if (next) {
      options.onPiece?.(played)
      played += 1
      const { player, ended } = play(next)
      mine.player = player
      await ended
      continue
    }
    if (written) break
    await new Promise<void>((resolve) => (wake = resolve))
  }
  const stopped = mine.stopped
  if (reading === mine) stopPiper()
  // Piper wrote nothing (a broken voice, a crash): the screen reads with its own voice instead.
  return stopped || played > 0
}

/**
 * Answers the window's questions about Piper. Window only: a phone cannot install a program or play on the computer.
 */
export function handleVoice(): void {
  const handlers = {
    stato: async () => piperState(),
    installa: installPiper,
    togli: async () => removePiper(),
    leggi: (sender: WebContents, pieces: unknown, language: unknown, options: unknown) => {
      const { speed, turn } = isObject(options) ? options : {}
      return readWithPiper(
        Array.isArray(pieces)
          ? pieces.slice(0, SPEECH_PIECES_MAX).map((piece) => cutText(piece, SPEECH_PIECE_MAX))
          : [],
        language === 'en' ? 'en' : 'it',
        {
          speed: typeof speed === 'number' && speed >= 0.5 && speed <= 3 ? speed : 1,
          // ! With the turn of the reading: a piece of the one just stopped may still be on its way.
          onPiece: (index) => !sender.isDestroyed() && sender.send('voce:pezzo', turn, index)
        }
      )
    },
    ferma: async () => stopPiper()
  }
  ipcMain.handle('voce', (event, name: string, ...values: unknown[]) => {
    if (!Object.hasOwn(handlers, name)) throw new Error(computerTexts().errors.unknownOperation)
    if (name === 'leggi') return handlers.leggi(event.sender, values[0], values[1], values[2])
    return (handlers[name as keyof typeof handlers] as () => unknown)()
  })
}
