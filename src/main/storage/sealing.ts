// The encrypted format of the chats and of their copies: AES-256-GCM with Node's own crypto module.
import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync } from 'crypto'
import { isObject } from '../../shared/validate'
import type { SealedFile } from '../../shared/encryption'

/** The mark of an encrypted file. ! It is the first key of the JSON: `looksSealed` reads only the start. */
const MARK = 'fioca-aes-256-gcm'

/** Bound to every file: a file of another program cannot be passed off as one of ours. */
const AAD = Buffer.from('fioca-dati-v2')

/** Salt of the key derivation. Fixed: the phrase alone must give back the key on another computer. */
const SALT = Buffer.from('fioca-frase-1')

/**
 * The data key of a recovery seed. scrypt makes each guess of a phrase slow; the seed has 88 random bits.
 *
 * @param seed - the random part of the phrase
 * @returns 32 bytes
 */
export function keyFromSeed(seed: Uint8Array): Buffer {
  return scryptSync(Buffer.from(seed), SALT, 32, { N: 1 << 14, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
}

/**
 * A short name of a key, written in each file: it tells «another key» apart from «damaged file».
 * It says nothing about the key itself.
 *
 * @param key - the data key
 * @returns 16 hex characters
 */
export function keyName(key: Buffer): string {
  return createHash('sha256').update('fioca-nome-chiave').update(key).digest('hex').slice(0, 16)
}

/**
 * Encrypts a text.
 *
 * @param text - the clear text, usually JSON
 * @param key - the data key
 * @returns the object to write as JSON
 */
export function seal(text: string, key: Buffer): SealedFile {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, nonce)
  cipher.setAAD(AAD)
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return {
    cifrato: MARK,
    v: 2,
    chiave: keyName(key),
    nonce: nonce.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    dati: body.toString('base64')
  }
}

/**
 * Whether a parsed value is an encrypted file of Fioca.
 *
 * @param value - anything read from a file or the network
 * @returns true when it has the mark
 */
export function isSealed(value: unknown): value is SealedFile {
  return isObject(value) && value.cifrato === MARK
}

/**
 * Whether a file's text starts like an encrypted file, without parsing it whole.
 *
 * @param start - the first bytes of the file
 * @returns true for an encrypted file
 */
export function looksSealed(start: string): boolean {
  return start.startsWith(`{"cifrato":"${MARK}"`)
}

/** Why an encrypted file did not open: no key here, a different key, or a damaged file. */
export type OpenFailure = 'nokey' | 'otherkey' | 'broken'

/**
 * Decrypts a file.
 *
 * @param file - the parsed object, already known to be sealed
 * @param key - the data key, or null if this computer has none
 * @returns the clear text, or why it cannot be read
 */
export function unseal(
  file: SealedFile,
  key: Buffer | null
): { ok: true; text: string } | { ok: false; why: OpenFailure } {
  if (!key) return { ok: false, why: 'nokey' }
  if (file.chiave !== keyName(key)) return { ok: false, why: 'otherkey' }
  try {
    const nonce = Buffer.from(String(file.nonce), 'base64')
    const tag = Buffer.from(String(file.tag), 'base64')
    if (file.v !== 2 || nonce.length !== 12 || tag.length !== 16) return { ok: false, why: 'broken' }
    const decipher = createDecipheriv('aes-256-gcm', key, nonce)
    decipher.setAAD(AAD)
    decipher.setAuthTag(tag)
    const text = Buffer.concat([decipher.update(Buffer.from(String(file.dati), 'base64')), decipher.final()])
    return { ok: true, text: text.toString('utf8') }
  } catch {
    // ! GCM refuses any changed byte: a damaged file never comes back half right.
    return { ok: false, why: 'broken' }
  }
}

/**
 * Reads the text of a data file, whether clear or encrypted.
 *
 * @param raw - the content of the file
 * @param key - the data key, or null
 * @returns the parsed JSON, or why it cannot be read (`broken` also for JSON that does not parse)
 */
export function openJson(
  raw: string,
  key: Buffer | null
): { ok: true; value: unknown } | { ok: false; why: OpenFailure } {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isSealed(parsed)) return { ok: true, value: parsed }
    const opened = unseal(parsed, key)
    return opened.ok ? { ok: true, value: JSON.parse(opened.text) } : opened
  } catch {
    return { ok: false, why: 'broken' }
  }
}

/** The start of an encrypted recording. Sound is bytes, not JSON: the file is header, then the body. */
const BYTES_MARK = Buffer.from('FIOCAENC1')

/**
 * Encrypts the bytes of a file.
 *
 * @param bytes - the clear content
 * @param key - the data key
 * @returns mark, key name (16), nonce (12), tag (16) and the encrypted body
 */
export function sealBytes(bytes: Buffer, key: Buffer): Buffer {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, nonce)
  cipher.setAAD(AAD)
  const body = Buffer.concat([cipher.update(bytes), cipher.final()])
  return Buffer.concat([BYTES_MARK, Buffer.from(keyName(key)), nonce, cipher.getAuthTag(), body])
}

/** @returns true for what `sealBytes` wrote */
export const areSealedBytes = (bytes: Buffer): boolean => bytes.subarray(0, BYTES_MARK.length).equals(BYTES_MARK)

/**
 * Decrypts what `sealBytes` wrote.
 *
 * @param file - the whole file
 * @param key - the data key, or null
 * @returns the clear bytes, or null with no key, another key or a damaged file
 */
export function unsealBytes(file: Buffer, key: Buffer | null): Buffer | null {
  if (!key || !areSealedBytes(file)) return null
  let at = BYTES_MARK.length
  /** The next piece of the header. */
  const take = (length: number) => file.subarray(at, (at += length))
  if (take(16).toString() !== keyName(key)) return null
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, take(12))
    decipher.setAAD(AAD)
    decipher.setAuthTag(take(16))
    return Buffer.concat([decipher.update(file.subarray(at)), decipher.final()])
  } catch {
    return null
  }
}
