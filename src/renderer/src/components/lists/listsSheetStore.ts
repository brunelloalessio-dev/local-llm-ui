/**
 * Whether the sheet of the lists is open. The sidebar entry and the sheet share it.
 */
import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

/**
 * Opens or closes the sheet of the lists.
 *
 * @param value - true to open
 */
export function showLists(value: boolean): void {
  open = value
  for (const listener of listeners) listener()
}

/** @returns whether the sheet is open */
export function useListsOpen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => open
  )
}
