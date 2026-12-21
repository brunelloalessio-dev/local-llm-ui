/**
 * The certificate of the server for the paired computers. It is signed by itself: nobody vouches for it, so the other
 * computer remembers its fingerprint when it is paired and refuses any other, as SSH does. Written here in a few
 * lines of DER, so that no package is needed.
 */
import { createHash, createPrivateKey, generateKeyPairSync, randomBytes, sign, X509Certificate } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'
import { isObject, isText } from '../shared/validate'
import { readSealed, writeSealed } from './storage/sealedFile'

/** How long the certificate lasts, in years. */
const YEARS = 20
/** The name on it. The address does not matter: what is checked is the fingerprint. */
const NAME = 'Fioca'

/** A piece of DER: its kind, its length, what is in it. */
function der(tag: number, ...parts: Uint8Array[]): Buffer {
  const body = Buffer.concat(parts)
  if (body.length < 128) return Buffer.concat([Buffer.from([tag, body.length]), body])
  const length = Buffer.from(body.length.toString(16).replace(/^(.(?:..)*)$/, '0$1'), 'hex')
  return Buffer.concat([Buffer.from([tag, 0x80 | length.length]), length, body])
}
const sequence = (...parts: Uint8Array[]): Buffer => der(0x30, ...parts)
/** ecdsa-with-SHA256, 1.2.840.10045.4.3.2. */
const SIGNATURE = sequence(Buffer.from('06082a8648ce3d040302', 'hex'))
/** A name with only its common name, 2.5.4.3. */
const named = (name: string): Buffer =>
  sequence(der(0x31, sequence(Buffer.from('0603550403', 'hex'), der(0x0c, Buffer.from(name)))))
/** A moment as certificates write it from 2050 on, and before. */
const moment = (date: Date): Buffer => {
  const digits = date.toISOString().replace(/[-:T]|\.\d+/g, '')
  return date.getUTCFullYear() < 2050 ? der(0x17, Buffer.from(digits.slice(2))) : der(0x18, Buffer.from(digits))
}

/** The key of the server and its certificate, as PEM. */
export type ServerIdentity = { key: string; cert: string }

/**
 * Makes a new key with its certificate.
 *
 * @param now - the moment it starts from
 * @returns both, as PEM
 */
export function makeIdentity(now = new Date()): ServerIdentity {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  // A day earlier, for a computer whose clock is a little behind.
  const from = new Date(now.getTime() - 86_400_000)
  const to = new Date(from)
  to.setUTCFullYear(to.getUTCFullYear() + YEARS)
  // A number that is never negative and never starts with a zero byte.
  const serial = Buffer.concat([Buffer.from([0x40]), randomBytes(15)])
  const body = sequence(
    der(0xa0, der(0x02, Buffer.from([2]))),
    der(0x02, serial),
    SIGNATURE,
    named(NAME),
    sequence(moment(from), moment(to)),
    named(NAME),
    publicKey.export({ type: 'spki', format: 'der' })
  )
  const signed = sequence(body, SIGNATURE, der(0x03, Buffer.from([0]), sign('sha256', body, privateKey)))
  const lines = signed
    .toString('base64')
    .match(/.{1,64}/g)!
    .join('\n')
  return {
    key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    cert: `-----BEGIN CERTIFICATE-----\n${lines}\n-----END CERTIFICATE-----\n`
  }
}

/**
 * The fingerprint of a certificate, which the other computers remember.
 *
 * @param cert - the certificate, as PEM or DER
 * @returns the SHA-256 of its bytes, in hex
 */
export const fingerprintOf = (cert: string | Buffer): string =>
  createHash('sha256').update(new X509Certificate(cert).raw).digest('hex')

/** Where the identity is, locked with the key of this computer. */
const IDENTITY_FILE = 'server-identity.bin'

/**
 * The identity of this server, made the first time.
 *
 * ! Its private key is never written in clear: on a computer that cannot lock it, the server for the paired computers
 * does not start.
 *
 * @returns the identity, or null when it cannot be kept
 */
export function serverIdentity(): ServerIdentity | null {
  try {
    const saved: unknown = JSON.parse(readSealed(IDENTITY_FILE) ?? '')
    if (isObject(saved) && isText(saved.key) && isText(saved.cert)) {
      const matches = new X509Certificate(saved.cert).checkPrivateKey(createPrivateKey(saved.key))
      if (matches) return { key: saved.key, cert: saved.cert }
    }
  } catch {
    // None yet.
  }
  // ! A file that is there but cannot be opened is not written over: the paired computers know that identity.
  if (hasIdentityFile()) return null
  const made = makeIdentity()
  return writeSealed(IDENTITY_FILE, JSON.stringify(made)) ? made : null
}

/** Whether an identity was made before, readable or not. */
function hasIdentityFile(): boolean {
  try {
    return readFileSync(join(app.getPath('userData'), IDENTITY_FILE)).length > 0
  } catch {
    return false
  }
}

/**
 * The mark two people compare on the two screens.
 * ! Sixteen figures: with eight, who stands in the middle finds a certificate with the same mark in minutes.
 *
 * @param fingerprint - of the certificate
 * @returns its start, in groups of four
 * @example markOf('0123456789abcdef…') // '0123 4567 89ab cdef'
 */
export const markOf = (fingerprint: string): string => (fingerprint.slice(0, 16).match(/.{4}/g) ?? []).join(' ')
