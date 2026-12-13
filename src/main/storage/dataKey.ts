// The key of the encrypted chats: kept in `chiave.bin` next to the data, itself locked with a secret
// of the system keychain (Keychain on the Mac, DPAPI on Windows): see `keychain.ts`.
import { app, safeStorage } from 'electron'
import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import { SEED_BYTES } from '../../shared/recoveryPhrase'
import { isObject } from '../../shared/validate'
import { isTestCopy } from '../paths'
import { canSeal, isOldSeal, openSecret, ownKey, sealSecret } from './keychain'
import { keyFromSeed, seal } from './sealing'

/** The seed of the phrase and the data key made from it, while encryption is on. */
let seed: Uint8Array | null = null
let key: Buffer | null = null

/** True when dati.json is encrypted and no key here opens it: nothing is written until the phrase comes. */
let locked = false

/**
 * The key file.
 *
 * @returns its full path, next to dati.json
 */
export function keyFile(): string {
  return join(app.getPath('userData'), 'chiave.bin')
}

/**
 * Whether the seed is kept with a fake lock instead of the system keychain.
 * ! A test copy (`npm run prova`, `npm run dev`, e2e) never touches the real Keychain. LUME_PORTACHIAVI=1
 * ! asks for the real one anyway, for a test by hand.
 *
 * @returns true in a test copy
 */
function fakeLock(): boolean {
  return isTestCopy() && process.env.LUME_PORTACHIAVI !== '1'
}

/**
 * Whether encryption can be offered here: it needs a keychain that really locks.
 *
 * @returns false on a Linux without a key service, where safeStorage would keep the seed in clear
 */
export function encryptionAvailable(): boolean {
  if (fakeLock() || ownKey()) return true
  if (!canSeal()) return false
  const backend = (safeStorage as { getSelectedStorageBackend?: () => string }).getSelectedStorageBackend?.()
  return backend !== 'basic_text'
}

/**
 * Reads the seed from the key file.
 *
 * @returns the seed, or null if there is no file or it cannot be opened (another user, keychain refused)
 */
function readSeed(): Uint8Array | null {
  try {
    const saved: unknown = JSON.parse(readFileSync(keyFile(), 'utf8'))
    if (!isObject(saved) || typeof saved.seme !== 'string') return null
    const wrapped = Buffer.from(saved.seme, 'base64')
    const clear = saved.modo === 'prova' ? wrapped : Buffer.from(openSecret(wrapped), 'base64')
    return clear.length === SEED_BYTES ? Uint8Array.from(clear) : null
  } catch {
    return null
  }
}

/** Reads the key at startup. With no key file, encryption is off. */
export function loadKey(): void {
  seed = existsSync(keyFile()) ? readSeed() : null
  key = seed ? keyFromSeed(seed) : null
  if (seed) renewLock(seed)
}

/**
 * Locks the key file again if an older version wrote it, so the Keychain stops asking. If it cannot
 * be done now the old file stays, and it is tried at the next start.
 *
 * @param current - the seed just read
 */
function renewLock(current: Uint8Array): void {
  try {
    const saved: unknown = JSON.parse(readFileSync(keyFile(), 'utf8'))
    if (!isObject(saved) || saved.modo === 'prova' || typeof saved.seme !== 'string') return
    if (isOldSeal(Buffer.from(saved.seme, 'base64'))) writeSeed(current)
  } catch (error) {
    console.error('The key file keeps its old lock:', error)
  }
}

/**
 * Saves the seed in the key file and reads it back.
 *
 * @param next - the seed of the phrase
 * @throws if the file cannot be written or does not give back the same seed
 */
export function writeSeed(next: Uint8Array): void {
  const clear = Buffer.from(next)
  const fake = fakeLock()
  const wrapped = fake ? clear : sealSecret(clear.toString('base64'))
  // ! Opened before the old file is replaced: a lock that does not open would lose the key.
  if (!fake && openSecret(wrapped) !== clear.toString('base64')) throw new Error('The new lock does not open')
  const target = keyFile()
  writeFileSync(
    `${target}.tmp`,
    JSON.stringify({ v: 1, modo: fake ? 'prova' : 'sistema', seme: wrapped.toString('base64') }),
    {
      encoding: 'utf8',
      mode: 0o600
    }
  )
  renameSync(`${target}.tmp`, target)
  const back = readSeed()
  if (!back || !clear.equals(Buffer.from(back))) throw new Error('The key file does not read back')
}

/**
 * Starts using a seed in memory: from now on every save is encrypted with its key.
 *
 * @param next - the seed, or null to stop encrypting
 */
export function useSeed(next: Uint8Array | null): void {
  seed = next
  key = next ? keyFromSeed(next) : null
}

/** Deletes the key file. Only once every file is back in clear. */
export function deleteKeyFile(): void {
  if (existsSync(keyFile())) unlinkSync(keyFile())
}

/** @returns the data key, or null while encryption is off */
export const currentKey = (): Buffer | null => key

/** @returns the seed, to show the phrase again from the computer, or null */
export const currentSeed = (): Uint8Array | null => seed

/** @returns whether the chats on disk wait for their phrase */
export const isLocked = (): boolean => locked

/**
 * Marks the chats on disk as waiting for their phrase, or not.
 *
 * @param value - true when dati.json cannot be opened with the key here
 */
export function setLocked(value: boolean): void {
  locked = value
}

/**
 * A value as the text of a file: encrypted when encryption is on.
 *
 * @param value - what to save
 * @param pretty - indent the clear JSON, as dati.json has always been
 * @returns the text to write
 */
export function fileText(value: unknown, pretty = false): string {
  const text = JSON.stringify(value, null, pretty ? 2 : undefined)
  return key ? JSON.stringify(seal(text, key)) : text
}
