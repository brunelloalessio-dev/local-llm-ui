/**
 * Whether the tidying of the Downloads is open. The sidebar entry and the sheet share it.
 */
import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

/** Hears when the sheet opens or closes. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Opens or closes the sheet. @param value - true to open */
export function showTidy(value: boolean): void {
  open = value
  for (const listener of listeners) listener()
}

/** @returns whether the sheet is open */
export const useTidyOpen = (): boolean => useSyncExternalStore(subscribe, () => open)
