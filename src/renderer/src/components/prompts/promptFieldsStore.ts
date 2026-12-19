// The saved request with blanks whose form is open. The «/» menu, the library and the palette ask for it;
// the composer shows the form, because it is where the request is sent from.
import { useSyncExternalStore } from 'react'
import type { SavedPrompt } from '../../../../shared/prompts'

/** The request waiting for its values, or null. */
let asked: SavedPrompt | null = null
const listeners = new Set<() => void>()

/**
 * Subscribes to the open form.
 *
 * @param listener - called when it opens or closes
 * @returns the unsubscribe
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Opens the form of a request, or closes it.
 *
 * @param prompt - the request with blanks, or null to close
 */
export function askFields(prompt: SavedPrompt | null): void {
  asked = prompt
  for (const listener of listeners) listener()
}

/**
 * The request whose form is open.
 *
 * @returns it, or null
 */
export const useAskedFields = (): SavedPrompt | null => useSyncExternalStore(subscribe, () => asked)
