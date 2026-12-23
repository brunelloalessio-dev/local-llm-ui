// Whether the sidebar is put away on a wide screen: a choice of this device, like the entries at its top.
import { useSyncExternalStore } from 'react'

/** localStorage key: absent while the sidebar is in sight. */
const HIDDEN_KEY = 'lume-sidebar-hidden'

const listeners = new Set<() => void>()

/** Subscribes to the choice. @param listener what to call at every change @returns how to stop */
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** @returns whether the sidebar is put away now */
const isHidden = () => localStorage.getItem(HIDDEN_KEY) !== null

/** Puts the sidebar away, or back in sight, and remembers it. */
export function toggleSidebar(): void {
  if (isHidden()) localStorage.removeItem(HIDDEN_KEY)
  else localStorage.setItem(HIDDEN_KEY, '1')
  for (const listener of listeners) listener()
}

/** @returns whether the sidebar is put away, redrawing when it changes */
export const useSidebarHidden = () => useSyncExternalStore(subscribe, isHidden)
