/**
 * Whether the sheet of the lists is open. The sidebar entry and the sheet share it.
 */
import { useSyncExternalStore } from 'react'

let open = false
// The list to show first, when one was asked for.
let wanted = ''
const listeners = new Set<() => void>()

/**
 * Opens or closes the sheet of the lists.
 *
 * @param value - true to open
 * @param name - the list to show first; without it, the first one
 */
export function showLists(value: boolean, name = ''): void {
  open = value
  wanted = name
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

/** @returns the name of the list to show first, empty for the first one */
export const wantedList = (): string => wanted
