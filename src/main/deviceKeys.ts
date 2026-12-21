import { createHash, randomBytes, timingSafeEqual } from 'crypto'
import { app } from 'electron'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import type { DeviceKey } from '../shared/devices'
import { DEVICE_NAME_MAX, DEVICE_USED_MS } from '../shared/limits'
import { boundedText, isObject, oneLine } from '../shared/validate'

/** A stored device: the public record plus the hash of its key. */
type Stored = DeviceKey & { hash: string }

/**
 * Where the keys of the paired computers are kept, next to the access code.
 *
 * @returns the path of chiavi.json
 */
export function deviceKeysFile(): string {
  return join(app.getPath('userData'), 'chiavi.json')
}

/**
 * Reads the stored devices; a missing or damaged file means no device.
 *
 * @returns the stored devices
 */
function load(): Stored[] {
  try {
    const parsed: unknown = JSON.parse(readFileSync(deviceKeysFile(), 'utf8'))
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is Stored => isObject(item) && Boolean(boundedText(item.id) && boundedText(item.hash, 64))
    )
  } catch {
    return []
  }
}

/**
 * Saves the devices by writing a new file and renaming it, so a crash cannot leave half a file.
 *
 * @param devices - everything to keep
 */
function save(devices: Stored[]): void {
  const file = deviceKeysFile()
  mkdirSync(dirname(file), { recursive: true })
  const temp = `${file}.tmp`
  writeFileSync(temp, JSON.stringify(devices, null, 2), { encoding: 'utf8', mode: 0o600 })
  renameSync(temp, file)
}

/**
 * The hash of a key. The key is 32 random bytes, so a plain SHA-256 is enough: there is nothing to guess.
 *
 * @param key - the key in clear
 * @returns the hash in hex
 */
const hashOf = (key: string): string => createHash('sha256').update(key).digest('hex')

/**
 * Creates the key of a new paired computer.
 *
 * @param name - what the server's window calls it
 * @returns the id and the key in clear: the only time the key exists outside the other computer
 * @example addDevice('Mac di Anna') // { id: '…', key: '…' }
 */
export function addDevice(name: string): { id: string; key: string } {
  const key = randomBytes(32).toString('base64url')
  const id = randomBytes(8).toString('hex')
  const devices = load()
  devices.push({
    id,
    name: oneLine(name, DEVICE_NAME_MAX) || 'Computer',
    created: Date.now(),
    lastUsed: null,
    hash: hashOf(key)
  })
  save(devices)
  return { id, key }
}

/**
 * The paired computers, without their hashes.
 *
 * @returns the list for the window
 */
export function listDevices(): DeviceKey[] {
  return load().map(({ id, name, created, lastUsed }) => ({ id, name, created, lastUsed }))
}

/**
 * Removes a computer: its key stops working at the next request.
 *
 * @param id - the device
 * @returns false if there was no such device
 */
export function revokeDevice(id: string): boolean {
  const devices = load()
  const left = devices.filter((device) => device.id !== id)
  if (left.length === devices.length) return false
  save(left)
  return true
}

/**
 * Checks a key in constant time and notes the use.
 *
 * @param id - the device claimed
 * @param key - the key sent
 * @returns the computer, if that is its key and it has not been revoked; otherwise null
 */
export function verifyDeviceKey(id: string, key: string): DeviceKey | null {
  const devices = load()
  const device = devices.find((item) => item.id === id)
  const got = Buffer.from(hashOf(key))
  const want = Buffer.from(device?.hash ?? hashOf('none'))
  const same = got.length === want.length && timingSafeEqual(got, want)
  if (!device || !same) return null
  // Once a minute is enough to say when it was used: a page asks several times a second.
  if (Date.now() - (device.lastUsed ?? 0) > DEVICE_USED_MS) {
    device.lastUsed = Date.now()
    save(devices)
  }
  const { id: known, name, created, lastUsed } = device
  return { id: known, name, created, lastUsed }
}
