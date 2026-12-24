/**
 * Whether the diary is open. The sidebar button, the notice of the evening and the sheet share it.
 */
import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

/** Tells the sheet to open or close. */
function changed(): void {
  for (const listener of listeners) listener()
}

/**
 * Opens or closes the diary.
 *
 * @param value - true to open
 */
export function showDiary(value: boolean): void {
  open = value
  changed()
}

/** @returns whether the sheet is open */
export function useDiaryOpen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => open
  )
}
