/**
 * The drawn signature kept for the next PDF, and the sender kept for the next letter. They stay on this computer, each
 * locked in a file of its own (`storage/sealedFile.ts`) that no copy, export or other device ever gets.
 *
 * ! Only the window asks for them: they are not in `operations.ts`.
 */
import { ipcMain } from 'electron'
import { LETTER_ADDRESS_MAX } from '../shared/limits'
import { isSignatureImage } from '../shared/pdfStamps'
import { boundedText } from '../shared/validate'
import { forgetSealed, readSealed, writeSealed } from './storage/sealedFile'

const SIGNATURE_FILE = 'firma.bin'
const SENDER_FILE = 'mittente.bin'

/** @returns the kept signature as a PNG data URL, or null when there is none or it cannot be opened here */
export function keptSignature(): string | null {
  const image = readSealed(SIGNATURE_FILE)
  return isSignatureImage(image) ? image : null
}

/**
 * Keeps a signature in place of the one before.
 *
 * @param image - the PNG sent by the page, not trusted
 * @returns whether it was kept
 */
export const keepSignature = (image: unknown): boolean => isSignatureImage(image) && writeSealed(SIGNATURE_FILE, image)

/** Throws the kept signature away. */
export const forgetSignature = (): void => forgetSealed(SIGNATURE_FILE)

/** @returns name and address kept for the letters, or null */
export const keptSender = (): string | null => boundedText(readSealed(SENDER_FILE), LETTER_ADDRESS_MAX) || null

/**
 * Keeps the sender of the letters in place of the one before.
 *
 * @param sender - name and address sent by the page, not trusted
 * @returns whether it was kept
 */
export function keepSender(sender: unknown): boolean {
  const text = boundedText(sender, LETTER_ADDRESS_MAX).trim()
  return Boolean(text) && writeSealed(SENDER_FILE, text)
}

/** Throws the kept sender away. */
export const forgetSender = (): void => forgetSealed(SENDER_FILE)

ipcMain.handle('signature:read', () => keptSignature())
ipcMain.handle('signature:keep', (_event, image: unknown) => keepSignature(image))
ipcMain.handle('signature:forget', () => forgetSignature())
ipcMain.handle('sender:read', () => keptSender())
ipcMain.handle('sender:keep', (_event, sender: unknown) => keepSender(sender))
ipcMain.handle('sender:forget', () => forgetSender())
