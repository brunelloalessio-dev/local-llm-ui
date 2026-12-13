// Whether the screen is locked, for what must stay quiet under the veil: dialogs and shortcuts.
import { useSyncExternalStore } from 'react'

let locked = false
const listeners = new Set<() => void>()

/** @param value whether the veil covers the window */
export function setScreenLocked(value: boolean) {
  locked = value
  listeners.forEach((listener) => listener())
}

/** @returns whether the veil covers the window */
export const isScreenLocked = () => locked

/** Calls back at every change. @param listener what to call @returns how to stop */
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** @returns whether the screen is locked, redrawing when it changes */
export const useScreenLocked = () => useSyncExternalStore(subscribe, isScreenLocked)
