/**
 * The rules of the lock of the window: when it closes by itself. No Electron here, so
 * the rules can be tested.
 */
import { LOCK_MINUTES, LOCK_MINUTES_DEFAULT } from './limits'

/** What the lock needs from the settings. */
export type LockRules = { lockOn: boolean; lockMinutes: number; lockOnSleep: boolean }

/** What the window of the computer knows about the lock. */
export type LockState = {
  /** The Mac can ask for Touch ID. */
  available: boolean
  /** The window is covered now. */
  locked: boolean
}

/**
 * A number of minutes the lock offers, or the default.
 *
 * @param value Anything that came from outside.
 * @returns One of `LOCK_MINUTES`.
 */
export function normalLockMinutes(value: unknown): number {
  return LOCK_MINUTES.find((minutes) => minutes === value) ?? LOCK_MINUTES_DEFAULT
}

/**
 * Whether Fioca should lock because nobody used the computer for a while.
 *
 * @param rules The lock settings.
 * @param idleSeconds Seconds since the last key or mouse movement, as the system counts them.
 * @returns True when the lock is on, it follows idle time, and the time has passed.
 * @example shouldLockForIdle({ lockOn: true, lockMinutes: 15, lockOnSleep: false }, 901) // true
 */
export function shouldLockForIdle(rules: LockRules, idleSeconds: number): boolean {
  return rules.lockOn && rules.lockMinutes > 0 && idleSeconds >= rules.lockMinutes * 60
}

/**
 * Whether Fioca should lock when the Mac goes to sleep or the screen locks.
 *
 * @param rules The lock settings.
 * @returns True when both the lock and the sleep option are on.
 */
export const shouldLockOnSleep = (rules: LockRules): boolean => rules.lockOn && rules.lockOnSleep
