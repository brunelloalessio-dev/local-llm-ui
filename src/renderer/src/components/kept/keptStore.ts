/**
 * Whether the sheet of the collection is open. The sidebar entry, the palette and the sheet share it.
 */
import { useSyncExternalStore } from 'react'

let open = false
// The thing to open at once, when one was asked for.
let wanted: string | null = null
const listeners = new Set<() => void>()

/**
 * Opens or closes the collection.
 *
 * @param value - true to open
 * @param id - the thing to open at once
 */
export function showKept(value: boolean, id: string | null = null): void {
  open = value
  wanted = id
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

/** @returns the id of the thing to open at once, only the first time it is asked */
export function takeWantedKept(): string | null {
  const id = wanted
  wanted = null
  return id
}
