// Whether «First tries» sits at the bottom of the sidebar. A choice of this device, like the steps done.
import { useSyncExternalStore } from 'react'

/** localStorage key: present when the entry was taken off the bar. */
const HIDDEN_KEY = 'lume-prove-nascoste'

/** Who redraws when the choice changes: the sidebar and the settings are apart. */
const listeners = new Set<() => void>()

/** Subscribes to the choice. */
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/**
 * Puts the entry on the bar or takes it off.
 *
 * @param shown true to show it
 */
export function setTriesShown(shown: boolean) {
  if (shown) localStorage.removeItem(HIDDEN_KEY)
  else localStorage.setItem(HIDDEN_KEY, '1')
  for (const listener of listeners) listener()
}

/** @returns whether the entry is on the bar */
export const useTriesShown = () => useSyncExternalStore(subscribe, () => localStorage.getItem(HIDDEN_KEY) === null)
