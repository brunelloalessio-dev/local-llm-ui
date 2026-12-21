/**
 * The drawn signature kept for the next PDF. It stays on this computer: a file of its own, locked with the
 * computer's key, that no copy, export or other device ever gets.
 *
 * ! Only the window asks for it: it is not in `operations.ts`. Without a key to lock it, it is not kept at all.
 */
import { app, ipcMain } from 'electron'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { isSignatureImage } from '../shared/pdfStamps'
import { canSeal, openSecret, sealSecret } from './storage/keychain'

/** Where the locked signature is. */
const signatureFile = () => join(app.getPath('userData'), 'firma.bin')

/** @returns the kept signature as a PNG data URL, or null when there is none or it cannot be opened here */
export function keptSignature(): string | null {
  try {
    const image = openSecret(readFileSync(signatureFile()))
    return isSignatureImage(image) ? image : null
  } catch {
    return null
  }
}

/**
 * Keeps a signature in place of the one before.
 *
 * @param image - the PNG sent by the page, not trusted
 * @returns whether it was kept
 */
export function keepSignature(image: unknown): boolean {
  if (!isSignatureImage(image)) return false
  try {
    if (!canSeal()) return false
    writeFileSync(signatureFile(), sealSecret(image), { mode: 0o600 })
    return true
  } catch {
    return false
  }
}

/** Throws the kept signature away. */
export function forgetSignature(): void {
  rmSync(signatureFile(), { force: true })
}

ipcMain.handle('signature:read', () => keptSignature())
ipcMain.handle('signature:keep', (_event, image: unknown) => keepSignature(image))
ipcMain.handle('signature:forget', () => forgetSignature())
