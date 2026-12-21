// A small thing kept on this computer only: a file of its own, locked with the computer's key, that no copy, export or
// other device ever gets. ! Without a key to lock it, it is not kept at all.
import { app } from 'electron'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { canSeal, openSecret, sealSecret } from './keychain'

/** Where the locked file is. */
const place = (name: string) => join(app.getPath('userData'), name)

/**
 * Opens a locked file.
 *
 * @param name - its name in the data folder
 * @returns what is in it, or null when there is none or this computer cannot open it
 */
export function readSealed(name: string): string | null {
  try {
    return openSecret(readFileSync(place(name)))
  } catch {
    return null
  }
}

/**
 * Locks a text in a file, in place of the one before.
 *
 * @param name - its name in the data folder
 * @param value - the text
 * @returns whether it was kept
 */
export function writeSealed(name: string, value: string): boolean {
  try {
    if (!canSeal()) return false
    writeFileSync(place(name), sealSecret(value), { mode: 0o600 })
    return true
  } catch {
    return false
  }
}

/** Throws a locked file away. @param name - its name in the data folder */
export const forgetSealed = (name: string): void => rmSync(place(name), { force: true })
