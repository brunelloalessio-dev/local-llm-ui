/**
 * Whether the sheet of the collection is open. The sidebar entry, the palette and the sheet share it.
 */
import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

/**
 * Opens or closes the collection.
 *
 * @param value - true to open
 */
export function showKept(value: boolean): void {
  open = value
  for (const listener of listeners) listener()
}

/** @returns whether the collection is open */
export function useKeptOpen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => open
  )
}
