// Encryption of the chats, as the window of the computer sees it. Only through IPC: never in
// `operations.ts`, so no other device can turn it on or off or read the phrase.
import { execFile } from 'child_process'
import { randomBytes } from 'crypto'
import { clipboard, ipcMain } from 'electron'
import { normalWord, phraseFromSeed, SEED_BYTES, splitPhrase, wordsToCheck } from '../shared/recoveryPhrase'
import type { EncryptionResult, EncryptionStatus, NewPhrase } from '../shared/encryption'
import { computerTexts } from './language'
import { loadStore } from './store'
import { currentKey, currentSeed, encryptionAvailable, isLocked } from './storage/dataKey'
import { turnOff, turnOn, usePhrase } from './storage/encryptionSwitch'

/** The phrase shown in the sheet and not yet confirmed, with the two words to write again. */
let pending: { seed: Uint8Array; check: [number, number] } | null = null

/**
 * Where encryption stands.
 *
 * @returns whether it can be used, whether it is on, and whether the chats wait for their phrase
 */
export function encryptionStatus(): EncryptionStatus {
  // ! Asked at every start. On Mac and Windows the key store is always there, and merely asking it makes macOS
  // want the password after each update: it is asked for real only when encryption is turned on.
  const available = process.platform === 'linux' ? encryptionAvailable() : true
  return { available, on: Boolean(currentKey()), locked: isLocked() }
}

/**
 * Makes a new phrase for the sheet. It is used only after `confirmPhrase`.
 *
 * @returns the twelve words and the two places to write again
 */
export function newPhrase(): NewPhrase {
  pending = { seed: Uint8Array.from(randomBytes(SEED_BYTES)), check: wordsToCheck() }
  return { words: phraseFromSeed(pending.seed), check: pending.check }
}

/**
 * Turns encryption on with the phrase just shown, once the two words written again match.
 *
 * @param answers - the two words, in the order of the places asked
 * @returns done, or why not
 */
export function confirmPhrase(answers: [string, string]): EncryptionResult {
  const texts = computerTexts().encryption
  if (!pending) return { ok: false, errore: texts.errors.noPhrase }
  const words = phraseFromSeed(pending.seed)
  const right = pending.check.every((place, at) => normalWord(String(answers[at] ?? '')) === words[place - 1])
  if (!right) return { ok: false, errore: texts.wrongWords }
  const result = turnOn(pending.seed)
  if (result.ok) pending = null
  return result
}

/**
 * Uses a phrase the user already has. When it opens chats that were waiting, the store is read again.
 *
 * @param text - the twelve words, as typed or pasted
 * @returns done, or why not
 */
export function enterPhrase(text: string): EncryptionResult {
  const wasLocked = isLocked()
  const result = usePhrase(splitPhrase(String(text ?? '')))
  if (result.ok && wasLocked) loadStore()
  return result
}

/**
 * Opens Apple's Passwords app, where the phrase can be kept and synced by iCloud. Older macOS have it in
 * System Settings; Windows has no app of the system for it.
 *
 * @returns true if something was opened
 */
function openPasswords(): Promise<boolean> {
  if (process.platform !== 'darwin') return Promise.resolve(false)
  return new Promise((resolve) => {
    execFile('open', ['-b', 'com.apple.Passwords'], (error) => {
      if (!error) return resolve(true)
      execFile('open', ['x-apple.systempreferences:com.apple.Passwords-Settings.extension'], (again) => resolve(!again))
    })
  })
}

/**
 * Puts the phrase on the clipboard and opens the Passwords app. The copy is made here and not in the
 * page: the clipboard of a web page can refuse, and then nothing would open. The phrase is the one in
 * the sheet (not yet confirmed) or the one kept; the clipboard is emptied after two minutes if nobody
 * has copied anything else.
 *
 * @returns true if the phrase was copied
 */
async function savePhrase(): Promise<boolean> {
  const seed = pending?.seed ?? currentSeed()
  if (!seed) return false
  const text = phraseFromSeed(seed).join(' ')
  clipboard.writeText(text)
  setTimeout(() => {
    void Promise.resolve(clipboard.readText()).then((now) => {
      if (now === text) clipboard.clear()
    })
  }, 120_000).unref()
  await openPasswords()
  return true
}

ipcMain.handle('encryption', (_event, action: unknown, argument: unknown) => {
  switch (action) {
    case 'status':
      return encryptionStatus()
    case 'newPhrase':
      return newPhrase()
    case 'enable':
      return confirmPhrase(Array.isArray(argument) ? [String(argument[0] ?? ''), String(argument[1] ?? '')] : ['', ''])
    case 'usePhrase':
      return enterPhrase(typeof argument === 'string' ? argument.slice(0, 2000) : '')
    case 'showPhrase': {
      const seed = currentSeed()
      return seed ? phraseFromSeed(seed) : null
    }
    case 'disable':
      return turnOff()
    case 'openPasswords':
      return savePhrase()
    default:
      return null
  }
})
