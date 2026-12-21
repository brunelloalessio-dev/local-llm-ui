// The lock of the window with Touch ID. Only through IPC: never in `operations.ts`, so no other
// device can lock or unlock it. It covers the window of the computer; phones and other computers
// stay behind the access code.
import { BrowserWindow, ipcMain, powerMonitor, systemPreferences } from 'electron'
import { shouldLockForIdle, shouldLockOnSleep, type LockState } from '../shared/lock'
import { computerTexts } from './language'
import { hideQuick } from './quickWindow'
import { getSettings } from './store'

/** How often the idle time is looked at, in milliseconds. */
const CHECK_EVERY = 15_000

let locked = false
/** The Touch ID dialog being shown, if any. */
let asking: Promise<boolean> | null = null

/** True on a Mac that has Touch ID (or can ask for the Mac password in its place). */
function available(): boolean {
  try {
    return process.platform === 'darwin' && systemPreferences.canPromptTouchID()
  } catch {
    return false
  }
}

/** @returns whether the window is covered now: other windows (the quick one) stay shut while it is */
export const isWindowLocked = (): boolean => locked

const whenLocked = new Set<() => void>()

/**
 * Adds something to do when the lock comes on, such as closing a window that does not know about it.
 *
 * @param run - what to do
 */
export const onLocked = (run: () => void): void => void whenLocked.add(run)

/** Changes the state and tells every window. */
function setLocked(value: boolean): void {
  if (locked === value) return
  locked = value
  // ! The small window would stay usable over the lock.
  if (locked) hideQuick()
  if (locked) for (const run of whenLocked) run()
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) window.webContents.send('lock:changed', locked)
  }
}

/** Covers the window now, from the menu or by itself. Does nothing where Touch ID is missing. */
export function lockNow(): void {
  if (available()) setLocked(true)
}

/**
 * Asks for Touch ID (the system dialog also offers the Mac password) and opens the window.
 *
 * @returns true when it opened
 */
async function unlock(): Promise<boolean> {
  if (!locked) return true
  // One system dialog at a time: a second click shares the first.
  asking ??= systemPreferences
    .promptTouchID(computerTexts().computer.lock.reason)
    .then(() => {
      setLocked(false)
      return true
    })
    // Cancelled or refused: it stays closed.
    .catch(() => false)
    .finally(() => {
      asking = null
    })
  return asking
}

/** Starts the checks: locked at start if the lock is on, then idle time, sleep and screen lock. */
export function startLock(): void {
  /** The lock rules from the current settings, read each time so changes apply at once. */
  const rules = () => getSettings()
  if (getSettings().lockOn && available()) locked = true
  setInterval(() => {
    if (!locked && available() && shouldLockForIdle(rules(), powerMonitor.getSystemIdleTime())) setLocked(true)
  }, CHECK_EVERY)
  /** Locks when the computer goes to sleep, if the rules ask for it. */
  const onSleep = () => {
    if (available() && shouldLockOnSleep(rules())) setLocked(true)
  }
  powerMonitor.on('suspend', onSleep)
  powerMonitor.on('lock-screen', onSleep)
}

ipcMain.handle('lock', async (_event, action: unknown): Promise<LockState | boolean | void> => {
  if (action === 'state') return { available: available(), locked }
  if (action === 'unlock') return unlock()
  if (action === 'lockNow') return lockNow()
})
