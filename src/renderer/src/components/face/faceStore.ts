/**
 * Whether the translator for two is open. The menu, the palette and the screen share it.
 */
import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

/**
 * Opens or closes the translator.
 *
 * @param value - true to open
 */
export function showFace(value: boolean): void {
  open = value
  for (const listener of listeners) listener()
}

/** @returns whether the translator is open */
export function useFaceOpen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => open
  )
}
