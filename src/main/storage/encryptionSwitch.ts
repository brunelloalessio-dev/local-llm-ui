// Turning the encryption of the chats on and off: every file that holds chats is moved from one form to
// the other, read back and compared, and the whole move goes back if one step fails.
import { copyFileSync, existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import { app } from 'electron'
import { seedFromPhrase } from '../../shared/recoveryPhrase'
import type { EncryptionResult } from '../../shared/encryption'
import { computerTexts } from '../language'
import { documentsFolder } from '../projectDocuments'
import { clearDiskText, copiesFolder, filePath, persist, readDataFile, replaceFile } from './disk'
import {
  currentKey,
  currentSeed,
  deleteKeyFile,
  encryptionAvailable,
  isLocked,
  setLocked,
  useSeed,
  writeSeed
} from './dataKey'
import { isSealed, keyFromSeed, keyName, looksSealed, seal, unseal } from './sealing'
import { openRecording, recordingPaths, sealRecording } from './recordings'
import { data } from './state'

/** The clear copy of dati.json kept only while the move is under way. */
const safetyCopy = (): string => join(app.getPath('userData'), 'dati.prima-della-cifratura.json')

/** Names of the weekly copies in the folder chosen by the user: nothing else there is touched. */
const WEEKLY_COPY = /^fioca-chat-\d{4}-\d{2}-\d{2}\.json$/

/**
 * The files of a folder that match a name.
 *
 * @param folder - where to look
 * @param name - the pattern of the names
 * @returns their full paths; none if the folder cannot be read
 */
function filesIn(folder: string, name: RegExp): string[] {
  try {
    return readdirSync(folder)
      .filter((file) => name.test(file))
      .map((file) => join(folder, file))
  } catch {
    return []
  }
}

/**
 * Every file next to the chats that holds them or something made from them, dati.json aside.
 * ! The daily copies, the copies before a restore, a set-aside damaged file, the search index and the project documents.
 *
 * @returns their full paths, those that exist
 */
function sideFiles(): string[] {
  const folder = app.getPath('userData')
  return [
    ...filesIn(copiesFolder(), /\.json$/),
    ...filesIn(folder, /^dati\.corrotto-\d+\.json$/),
    join(folder, 'embeddings.json'),
    join(folder, 'document-embeddings.json'),
    // The text of the project documents: policies and contracts say at least as much as the chats.
    ...filesIn(documentsFolder(), /\.json$/)
  ].filter((path) => existsSync(path))
}

/** @returns the weekly copies in the folder of the automatic copy, if one is set and reachable */
function weeklyCopies(): string[] {
  const folder = data.settings.autoCopyFolder
  return folder ? filesIn(folder, WEEKLY_COPY) : []
}

/**
 * Writes a file through a temporary one, after checking that the new text gives back the old one.
 *
 * @param path - the file
 * @param text - its new text
 * @param check - true if the new text, read back from disk, is right
 * @throws if writing or the check fails: the file is left as it was
 */
function rewrite(path: string, text: string, check: (written: string) => boolean): void {
  const tmp = `${path}.tmp`
  writeFileSync(tmp, text, 'utf8')
  if (!check(readFileSync(tmp, 'utf8'))) {
    unlinkSync(tmp)
    throw new Error(`Read back differs: ${path}`)
  }
  replaceFile(tmp, path)
}

/**
 * Encrypts one file as it is, byte for byte, if it is still in clear.
 *
 * @param path - the file
 * @param key - the data key
 * @throws if it cannot be written or read back
 */
function sealFile(path: string, key: Buffer): void {
  const clear = readFileSync(path, 'utf8')
  if (looksSealed(clear)) return
  rewrite(path, JSON.stringify(seal(clear, key)), (written) => {
    const back = unseal(JSON.parse(written), key)
    return back.ok && back.text === clear
  })
}

/**
 * Decrypts one file, if it is encrypted with this key.
 *
 * @param path - the file
 * @param key - the data key
 * @throws if it cannot be written or read back
 */
function openFile(path: string, key: Buffer): void {
  const raw = readFileSync(path, 'utf8')
  if (!looksSealed(raw)) return
  const parsed: unknown = JSON.parse(raw)
  if (!isSealed(parsed) || parsed.chiave !== keyName(key)) return
  const opened = unseal(parsed, key)
  if (!opened.ok) throw new Error(`Cannot open: ${path}`)
  rewrite(path, opened.text, (written) => written === opened.text)
}

/**
 * Applies a change to some files, carrying on past the ones that fail.
 *
 * @param paths - the files
 * @param change - what to do to each
 * @returns how many failed
 */
function eachFile(paths: string[], change: (path: string) => void): number {
  let failed = 0
  for (const path of paths) {
    try {
      change(path)
    } catch (error) {
      failed += 1
      console.error('Encryption move:', error instanceof Error ? error.message : error)
    }
  }
  return failed
}

/**
 * Turns encryption on with a seed: a clear copy first, then every file encrypted, read back and compared
 * with the clear copy; the clear copy goes only at the end. On any failure everything goes back.
 *
 * @param seed - the seed of the phrase, already checked
 * @returns done, or why not
 */
export function turnOn(seed: Uint8Array): EncryptionResult {
  const texts = computerTexts().encryption.errors
  if (!encryptionAvailable()) return { ok: false, errore: texts.unavailable }
  if (currentKey() || isLocked()) return { ok: false, errore: texts.alreadyOn }
  const key = keyFromSeed(seed)
  try {
    persist()
    copyFileSync(filePath(), safetyCopy())
    // ! A copy cut short (full disk) must not be the way back: it is read before going on.
    if (!('state' in readDataFile(safetyCopy()))) throw new Error('The clear copy cannot be read back')
    writeSeed(seed)
    useSeed(seed)
    const expected = clearDiskText()
    rewrite(filePath(), JSON.stringify(seal(expected, key)), (written) => {
      const back = unseal(JSON.parse(written), key)
      return back.ok && back.text === expected
    })
    for (const path of sideFiles()) sealFile(path, key)
    for (const path of recordingPaths()) sealRecording(path, key)
    const reread = readDataFile(filePath())
    const before = readDataFile(safetyCopy())
    if (!('state' in reread) || !('state' in before) || JSON.stringify(reread.state) !== JSON.stringify(before.state))
      throw new Error('The encrypted chats do not match the clear ones')
  } catch (error) {
    console.error('Encryption on failed:', error instanceof Error ? error.message : error)
    goBackToClear(key)
    return { ok: false, errore: texts.failedOn }
  }
  // The copies in a folder or in iCloud Drive: a disk not plugged in or a file not downloaded stays as it is.
  eachFile(weeklyCopies(), (path) => sealFile(path, key))
  unlinkSync(safetyCopy())
  return { ok: true }
}

/**
 * Undoes a half-made move to encryption: every file back in clear, the clear copy back in place, no key.
 *
 * @param key - the key of the move
 */
function goBackToClear(key: Buffer): void {
  eachFile(sideFiles(), (path) => openFile(path, key))
  eachFile(recordingPaths(), (path) => openRecording(path, key))
  if (existsSync(safetyCopy())) {
    // Only a copy that reads back goes over dati.json: a broken one would replace a file that may be fine.
    if ('state' in readDataFile(safetyCopy())) copyFileSync(safetyCopy(), filePath())
    unlinkSync(safetyCopy())
  }
  useSeed(null)
  try {
    deleteKeyFile()
  } catch {
    /* a key file left behind opens nothing: dati.json is in clear */
  }
}

/**
 * Turns encryption off: every file back in clear, read back and compared, and only then the key file goes.
 *
 * @returns done, or why not
 */
export function turnOff(): EncryptionResult {
  const texts = computerTexts().encryption.errors
  const key = currentKey()
  const seed = currentSeed()
  if (!key || !seed) return { ok: false, errore: texts.notOn }
  try {
    // A copy that cannot be opened (damaged) must not keep encryption on for ever: it stays as it is.
    if (eachFile(sideFiles(), (path) => openFile(path, key)) > 0)
      console.error('Encryption off: some copies could not be opened and stay encrypted')
    if (eachFile(recordingPaths(), (path) => openRecording(path, key)) > 0)
      console.error('Encryption off: some recordings could not be opened and stay encrypted')
    useSeed(null)
    persist()
    const raw = readFileSync(filePath(), 'utf8')
    if (looksSealed(raw) || !('state' in readDataFile(filePath()))) throw new Error('dati.json is not clear')
  } catch (error) {
    console.error('Encryption off failed:', error instanceof Error ? error.message : error)
    useSeed(seed)
    persist()
    eachFile(sideFiles(), (path) => sealFile(path, key))
    eachFile(recordingPaths(), (path) => sealRecording(path, key))
    return { ok: false, errore: texts.failedOff }
  }
  eachFile(weeklyCopies(), (path) => openFile(path, key))
  deleteKeyFile()
  return { ok: true }
}

/**
 * Uses a phrase written by the user: it opens chats waiting for their key, or turns encryption on with it
 * so copies encrypted on another computer can be restored here.
 *
 * @param phrase - the twelve words as typed
 * @returns done, or why not
 */
export function usePhrase(phrase: string[]): EncryptionResult {
  const texts = computerTexts().encryption.errors
  const read = seedFromPhrase(phrase)
  if (!read.ok) {
    if (read.why === 'count') return { ok: false, errore: texts.count(phrase.length) }
    return { ok: false, errore: read.why === 'word' ? texts.word(read.at) : texts.check }
  }
  if (!isLocked()) return turnOn(read.seed)
  useSeed(read.seed)
  if (!('state' in readDataFile(filePath()))) {
    useSeed(null)
    return { ok: false, errore: texts.otherPhrase }
  }
  try {
    writeSeed(read.seed)
  } catch {
    useSeed(null)
    return { ok: false, errore: texts.failedOn }
  }
  setLocked(false)
  return { ok: true }
}

/**
 * At startup, finishes a move cut short by a crash: with the key here, encrypts what is still in clear;
 * the clear copy of the move goes once dati.json has been read.
 * ! Called only after dati.json opened: until then the clear copy may be the only good one.
 */
export function finishEncryptionMove(): void {
  const key = currentKey()
  if (key) {
    const failed = eachFile([filePath(), ...sideFiles()], (path) => sealFile(path, key))
    eachFile(recordingPaths(), (path) => sealRecording(path, key))
    if (failed) return
  }
  if (existsSync(safetyCopy())) unlinkSync(safetyCopy())
}
