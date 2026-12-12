// Dictation with the speech recognition of the Mac: `dictation-helper` listens and sends the words.
import { ipcMain, type WebContents } from 'electron'
import { spawn, type ChildProcess } from 'child_process'
import { cutText, isObject } from '../shared/validate'
import { VOICE_TEXT_MAX } from '../shared/limits'
import { nativeHelperPath } from './nativeHelper'

/** How long the helper has to turn the microphone on, before the browser's dictation takes over. */
const START_TIMEOUT_MS = 8000

/** How long the helper has to say its last words after Stop, before it is killed. */
const STOP_GRACE_MS = 3000

/** Only one dictation at a time: the microphone is one. */
let running: ChildProcess | null = null

/**
 * Starts listening and sends each line of the helper to the window.
 * Resolves true once the microphone is on, false if it cannot (so the caller falls back).
 *
 * @param sender - the window that asked, and gets the words
 * @param locale - language code such as `it-IT`
 * @returns whether the dictation is running
 */
export function startVoice(sender: WebContents, locale: unknown): Promise<boolean> {
  const helper = nativeHelperPath('dictation-helper')
  if (!helper || running || typeof locale !== 'string' || !/^[a-z]{2,3}-[A-Z]{2}$/.test(locale)) {
    return Promise.resolve(false)
  }
  return new Promise((resolve) => {
    const child = spawn(helper, ['listen', locale], { stdio: ['pipe', 'pipe', 'ignore'] })
    running = child
    // ! A window that closes or reloads must not leave the microphone on.
    const kill = () => child.kill()
    sender.once('destroyed', kill)
    sender.once('did-start-navigation', kill)
    let ready = false
    let buffer = ''
    /** Closes the dictation once: tells the window if it had started, and settles the promise. */
    const finish = () => {
      sender.removeListener('destroyed', kill)
      sender.removeListener('did-start-navigation', kill)
      if (running === child) running = null
      if (!ready) resolve(false)
      else if (!sender.isDestroyed()) sender.send('voice:end')
      ready = false
    }
    const timer = setTimeout(() => child.kill(), START_TIMEOUT_MS)
    child.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('utf8')
      let newline = buffer.indexOf('\n')
      while (newline >= 0) {
        const line = buffer.slice(0, newline)
        buffer = buffer.slice(newline + 1)
        newline = buffer.indexOf('\n')
        let message: unknown
        try {
          message = JSON.parse(line)
        } catch {
          continue
        }
        if (!isObject(message)) continue
        if (message.ready === true && !ready) {
          ready = true
          clearTimeout(timer)
          resolve(true)
        } else if (typeof message.text === 'string' && !sender.isDestroyed()) {
          sender.send('voice:text', cutText(message.text, VOICE_TEXT_MAX))
        }
      }
    })
    child.on('error', () => {
      clearTimeout(timer)
      finish()
    })
    child.on('close', () => {
      clearTimeout(timer)
      finish()
    })
  })
}

/** Stops listening: the helper finishes the last words when its input closes. */
export function stopVoice(): void {
  const child = running
  if (!child) return
  // Free at once: a new press right after Stop must start a new dictation, not the browser's.
  running = null
  child.stdin?.end()
  // The helper ends by itself after the last words; if it does not, it is killed.
  setTimeout(() => child.kill(), STOP_GRACE_MS).unref()
}

/** Kills the helper at once, when the app quits. */
export function killVoice(): void {
  running?.kill()
}

// Only the window asks: never in `operations.ts`, so no other device can switch the microphone on.
ipcMain.handle('voice:start', (event, locale: unknown) => startVoice(event.sender, locale))
ipcMain.on('voice:stop', () => stopVoice())
