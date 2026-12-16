/**
 * Which study deck the chat menu asked to open. The card under the answer reads it.
 * Nothing is stored here: the missed cards stay on the message.
 */
import { useSyncExternalStore } from 'react'

/** A request to show one answer's cards. `nonce` changes every time, so the same choice opens again. */
type OpenStudy = { messageId: string; missedOnly: boolean; nonce: number }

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
 * @param missedOnly - only the cards marked to review
 */
export function openStudy(messageId: string, missedOnly: boolean): void {
  nonce += 1
  open = { messageId, missedOnly, nonce }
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
