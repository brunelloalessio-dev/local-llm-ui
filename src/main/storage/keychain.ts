// Locks small secrets to this computer: the seed of the encrypted chats and the keys of the settings.
//
// On the Mac the key that locks them is kept in the Keychain through the system's `security` tool.
// Fioca is signed without an Apple account, so for macOS every new version is another program: asked
// by Fioca itself, the Keychain wants the password after each update; asked through `security`, never.
// ? The price: any program run by the same user can ask `security` too. Against a Mac taken away or
// ? switched off it protects as before. With an Apple developer signature this could go back.
import { execFileSync } from 'child_process'
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'
import { safeStorage } from 'electron'
import { isTestCopy } from '../paths'

/** Marks what is locked with our own key: anything else was locked by `safeStorage`. */
const PREFIX = Buffer.from('k1:')
const IV_BYTES = 12
const TAG_BYTES = 16
/** What `security` answers when there is no such item. */
const NOT_FOUND = 44
const ACCOUNT = 'fioca'

/** Runs `security` with these arguments and lines on its input, and gives back what it printed. */
export type SecurityTool = (args: string[], input?: string) => string

/** @type the real tool */
const system: SecurityTool = (args, input = '') =>
  execFileSync('/usr/bin/security', args, { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })

let cached: Buffer | null = null

/**
 * The key of this computer, made the first time.
 *
 * ! Made only when the Keychain says there is none: after any other error (a refusal, a locked
 * Keychain) a new key would shut out for good what the old one locked.
 *
 * @param run - the `security` tool
 * @param service - name of the item in the Keychain
 * @returns 32 bytes
 * @throws if the Keychain cannot be read or written
 */
export function machineKey(run: SecurityTool = system, service = serviceName()): Buffer {
  /** Reads the key stored in the Keychain. */
  const find = () => Buffer.from(run(['find-generic-password', '-s', service, '-a', ACCOUNT, '-w']).trim(), 'hex')
  let found: Buffer
  try {
    found = find()
  } catch (error) {
    if ((error as { status?: number }).status !== NOT_FOUND) throw error
    // On the input, not among the arguments: the list of processes would show it.
    const made = randomBytes(32).toString('hex')
    run(['-i'], `add-generic-password -s "${service}" -a "${ACCOUNT}" -w "${made}"\n`)
    found = find()
  }
  if (found.length !== 32) throw new Error('The key in the Keychain is not one of Fioca')
  return found
}

/** A test copy asked to try the real Keychain keeps its own item. */
function serviceName(): string {
  return isTestCopy() ? 'Fioca machine key (test)' : 'Fioca machine key'
}

/**
 * Whether secrets are locked with our key. A test copy never touches the real Keychain, unless
 * LUME_PORTACHIAVI=1 asks for it.
 *
 * @returns true on the Mac
 */
export function ownKey(): boolean {
  return process.platform === 'darwin' && (!isTestCopy() || process.env.LUME_PORTACHIAVI === '1')
}

/** @returns whether secrets can be locked here; on the Mac without asking the Keychain anything */
export function canSeal(): boolean {
  return ownKey() || safeStorage.isEncryptionAvailable()
}

/** @returns the key, read once for the whole run */
const key = () => (cached ??= machineKey())

/**
 * Locks a secret.
 *
 * @param value - the secret
 * @returns the bytes to save
 */
export function sealSecret(value: string): Buffer {
  if (!ownKey()) return safeStorage.encryptString(value)
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  const body = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return Buffer.concat([PREFIX, iv, cipher.getAuthTag(), body])
}

/** @param sealed - bytes of a secret @returns whether an older version locked it, and it should be locked again */
export const isOldSeal = (sealed: Buffer): boolean => ownKey() && !sealed.subarray(0, PREFIX.length).equals(PREFIX)

/**
 * Opens a secret.
 *
 * ! What an older version locked goes through `safeStorage`: on the Mac that is the last time it asks.
 *
 * @param sealed - what `sealSecret` or an older version saved
 * @returns the secret
 * @throws if this computer cannot open it
 */
export function openSecret(sealed: Buffer): string {
  if (!sealed.subarray(0, PREFIX.length).equals(PREFIX)) return safeStorage.decryptString(sealed)
  const iv = sealed.subarray(PREFIX.length, PREFIX.length + IV_BYTES)
  const tag = sealed.subarray(PREFIX.length + IV_BYTES, PREFIX.length + IV_BYTES + TAG_BYTES)
  const decipher = createDecipheriv('aes-256-gcm', key(), iv)
  decipher.setAuthTag(tag)
  const body = sealed.subarray(PREFIX.length + IV_BYTES + TAG_BYTES)
  return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8')
}
