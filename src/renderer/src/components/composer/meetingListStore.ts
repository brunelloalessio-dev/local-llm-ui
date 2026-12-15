/**
 * Whether the meetings sheet is open. The meeting button and the sheet share it.
 */
import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

/** Tells the listeners that the sheet opened or closed. */
function changed(): void {
  for (const listener of listeners) listener()
}

/**
 * Opens or closes the meetings sheet.
 *
 * @param value - true to open
 */
export function showMeetings(value: boolean): void {
  open = value
  changed()
}

/** @returns whether the sheet is open */
export function useMeetingsOpen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => open
  )
}
