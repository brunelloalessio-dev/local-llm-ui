/**
 * Downloads whisper.cpp and its model for Windows, which has no speech recognition Fioca can use, and removes them.
 *
 * ! Asked by a button of the Settings, only from the window (IPC, never `operations.ts`): no other device can have a
 * program put here. Each file is compared with its fingerprint before it is opened, and of the zip only the program and
 * its libraries are written. The files of who set it up by hand are never touched.
 */
import { createHash } from 'node:crypto'
import { createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { ipcMain } from 'electron'
import { openZip } from '../shared/office/zip'
import { isText } from '../shared/validate'
import {
  keptEntry,
  WHISPER_LIST,
  WHISPER_MODEL,
  WHISPER_PROGRAM,
  type WhisperFile,
  type WhisperState
} from '../shared/whisperInstall'
import { computerTexts } from './language'
import { whisperBusy, whisperFolder, whisperReady, whisperStarts } from './whisperText'

/** Longest wait for a file: the model is 190 MB, and a line may be slow. */
const DOWNLOAD_TIMEOUT_MS = 45 * 60_000

let installing = false
let arrived = 0
let lastError = ''

/** What was put here by the button; empty when it was set up by hand, or not at all. */
function ownFiles(): string[] {
  try {
    const list: unknown = JSON.parse(readFileSync(join(whisperFolder(), WHISPER_LIST), 'utf8'))
    // ! Plain names only: the list can never point out of the folder.
    return Array.isArray(list) ? list.filter((name): name is string => isText(name) && /^[\w.-]+$/.test(name)) : []
  } catch {
    return []
  }
}

/** @returns whether the program and a model are there, and how the download goes */
export function whisperState(): WhisperState {
  const part = Math.min(1, arrived / (WHISPER_PROGRAM.bytes + WHISPER_MODEL.bytes))
  const removable = ownFiles().length > 0
  return { installed: whisperReady(), removable, installing, part, ...(lastError && { error: lastError }) }
}

/**
 * Downloads a file, and keeps it only if it is the one expected.
 *
 * @param file - where it is, and its fingerprint
 * @param to - where it goes, once checked
 * @throws When it does not arrive whole, or is another file.
 */
export async function downloadChecked({ url, bytes, sha256 }: WhisperFile, to: string): Promise<void> {
  const part = `${to}.part`
  const answer = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) })
  if (!answer.ok || !answer.body) throw new Error(`${answer.status}`)
  const hash = createHash('sha256')
  let size = 0
  const watch = new Transform({
    transform(piece: Buffer, _encoding, next) {
      size += piece.length
      arrived += piece.length
      hash.update(piece)
      // ! Another file, longer than it should be, must not fill the disk.
      next(size > bytes ? new Error('size') : null, piece)
    }
  })
  try {
    // Whatever goes wrong on either side, a full disk too, ends here.
    await pipeline(
      Readable.fromWeb(answer.body as Parameters<typeof Readable.fromWeb>[0]),
      watch,
      createWriteStream(part)
    )
    if (size !== bytes || hash.digest('hex') !== sha256) throw new Error('fingerprint')
    renameSync(part, to)
  } catch (error) {
    rmSync(part, { force: true })
    throw error
  }
}

/** Takes the program and its libraries out of the zip. @returns their names */
async function unpack(zip: string, folder: string): Promise<string[]> {
  const own = new Set(ownFiles())
  const read = openZip(new Uint8Array(readFileSync(zip)))
  const names: string[] = []
  for (const entry of read.names) {
    const name = keptEntry(entry)
    // ! A file somebody put there by hand stays theirs: it is neither written over nor taken away later.
    if (!name || (existsSync(join(folder, name)) && !own.has(name))) continue
    writeFileSync(join(folder, name), await read.bytes(entry))
    names.push(name)
  }
  if (!existsSync(join(folder, 'whisper-cli.exe'))) throw new Error('zip')
  return names
}

/** Downloads what is missing. @returns the state after it */
export async function installWhisper(): Promise<WhisperState> {
  if (installing || whisperReady()) return whisperState()
  installing = true
  arrived = 0
  lastError = ''
  const folder = whisperFolder()
  const zip = join(folder, 'whisper.zip')
  try {
    mkdirSync(folder, { recursive: true })
    await downloadChecked(WHISPER_PROGRAM, zip)
    const names = await unpack(zip, folder)
    const model = join(folder, WHISPER_MODEL.name)
    const missing = !existsSync(model) || ownFiles().includes(WHISPER_MODEL.name)
    // The list first: a download stopped halfway can still be taken away.
    writeFileSync(join(folder, WHISPER_LIST), JSON.stringify([...names, ...(missing ? [WHISPER_MODEL.name] : [])]))
    if (missing) await downloadChecked(WHISPER_MODEL, model)
    // ! Some computers lack a library of Windows the program needs: «ready» would not be true.
    if (!(await whisperStarts())) lastError = computerTexts().whisper.wontStart
  } catch {
    lastError = computerTexts().whisper.failed
  } finally {
    rmSync(zip, { force: true })
    installing = false
  }
  return whisperState()
}

/** Removes only what the button downloaded. @returns the state after it */
export function removeWhisper(): WhisperState {
  // ! While it reads, Windows holds its files: half of them would go and half would stay.
  if (installing || whisperBusy()) {
    lastError = computerTexts().whisper.busy
    return whisperState()
  }
  const folder = whisperFolder()
  lastError = ''
  try {
    for (const name of [...ownFiles(), WHISPER_LIST]) rmSync(join(folder, name), { force: true })
  } catch {
    // The list is the last to go: pressed again, it takes the rest.
    lastError = computerTexts().whisper.busy
  }
  return whisperState()
}

ipcMain.handle('whisper:state', () => whisperState())
ipcMain.handle('whisper:install', () => installWhisper())
ipcMain.handle('whisper:remove', () => removeWhisper())
