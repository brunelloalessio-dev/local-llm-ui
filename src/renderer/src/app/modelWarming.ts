// Loading the model of a chat while its message is written. One load at a time for the whole screen;
// the candle and the status line read whether one is running.
import { useSyncExternalStore } from 'react'

/** The model being loaded now, or null. */
let loading: string | null = null
/** The models already asked for, so that every key press does not ask again. */
const asked = new Set<string>()
const listeners = new Set<() => void>()

/** Tells the subscribers that the model being loaded has changed. */
function notify(): void {
  for (const listener of listeners) listener()
}

/**
 * Starts loading a model, once: a model already asked for is asked again only after its load ended
 * without it being in memory.
 *
 * The status, read every few seconds, then shows the model in memory.
 *
 * @param model - the model of the chat
 * @param load - the operation that loads it and says whether it is in memory
 */
export function startWarming(model: string, load: (model: string) => Promise<{ loaded: boolean }>): void {
  if (asked.has(model)) return
  asked.add(model)
  loading = model
  notify()
  void load(model)
    .catch(() => ({ loaded: false }))
    .then(({ loaded }) => {
      if (!loaded) asked.delete(model)
      if (loading === model) loading = null
      notify()
    })
}

/**
 * Forgets that a model was loaded, so writing loads it again: after Ollama has let it go.
 *
 * @param model - the model no longer in memory
 */
export function forgetWarming(model: string): void {
  asked.delete(model)
}

/**
 * The model being loaded while a message is written, for the screen.
 *
 * @returns its name, or null when nothing is loading
 */
export function useModelWarming(): string | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => loading
  )
}
