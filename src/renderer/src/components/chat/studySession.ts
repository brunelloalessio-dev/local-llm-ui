/**
 * Which study deck the chat menu asked to open. The card under the answer reads it.
 * Nothing is stored here: the missed cards stay on the message.
 */
import { useSyncExternalStore } from 'react'

/** Which cards to open: the whole deck, the missed ones, or the ones due today. */
export type StudyScope = 'all' | 'missed' | 'due'
/** A request to show one answer's cards. `nonce` changes every time, so the same choice opens again. */
type OpenStudy = { messageId: string; scope: StudyScope; nonce: number }

let open: OpenStudy | null = null
let nonce = 0
const listeners = new Set<() => void>()

/** Tells the open chat that the choice changed. */
function changed(): void {
  for (const listener of listeners) listener()
}

/**
 * Asks the card of an answer to show its deck.
 *
 * @param messageId - the answer
 * @param scope - which cards of the deck
 */
export function openStudy(messageId: string, scope: StudyScope): void {
  nonce += 1
  open = { messageId, scope, nonce }
  changed()
}

/**
 * The request has been served: coming back to the chat must not start the round again.
 *
 * @param served - the `nonce` of the request
 */
export function closeStudy(served: number): void {
  if (open?.nonce !== served) return
  open = null
  changed()
}

/**
 * The deck the menu asked for, or null.
 *
 * @returns the request
 */
export function useStudyOpen(): OpenStudy | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => open
  )
}
