// Whether the sheet with the names of the colours is open: the menu of a chat opens it, and closes meanwhile.
import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

/** Opens or closes the sheet. @param value true to open */
export function showTagNames(value: boolean): void {
  open = value
  for (const listener of listeners) listener()
}

/** Calls back at every change. @param listener what to call @returns how to stop */
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** @returns whether the sheet is open */
export const useTagNamesOpen = () => useSyncExternalStore(subscribe, () => open)
