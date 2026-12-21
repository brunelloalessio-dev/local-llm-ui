// The hint about adding Fioca to the Home Screen: closed, it comes back after a month. Logic only.
import { HOME_HINT_DAYS } from './limits'

/** Where each phone keeps when the hint was closed, in milliseconds. */
export const HOME_HINT_KEY = 'lume-home-hint'

/**
 * Whether the hint shows now.
 *
 * @param closed What this phone saved when the hint was closed, null if it never was.
 * @param now The current time, in milliseconds.
 * @returns false for a month after it was closed; true otherwise, also when the saved date makes no sense
 * @example showsHomeHint(null, Date.now()) // true
 */
export function showsHomeHint(closed: string | null, now: number): boolean {
  const at = Number(closed || NaN)
  if (!Number.isFinite(at) || at > now) return true
  return now - at >= HOME_HINT_DAYS * 86_400_000
}
