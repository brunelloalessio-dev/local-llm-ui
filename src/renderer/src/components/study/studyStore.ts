/**
 * Whether the cards of today is open. The sidebar button and the sheet share it.
 */
import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

/** Tells the sheet to open or close. */
function changed(): void {
  for (const listener of listeners) listener()
}

/**
 * Opens or closes the cards of today.
 *
 * @param value - true to open
 */
export function showStudy(value: boolean): void {
  open = value
  changed()
}

/** @returns whether the sheet is open */
export function useStudySheetOpen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => open
  )
}
