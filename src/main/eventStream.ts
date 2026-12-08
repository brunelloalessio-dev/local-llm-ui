import type { ChatEvent } from '../shared/types'

/**
 * Reply events go to everyone: the window receives them at once, the other devices ask for
 * them starting from the last number they saw.
 */

/** How many events are kept for those who ask later. */
const KEPT = 500

let lastSeq = 0
const log: { n: number; event: ChatEvent }[] = []
const listeners = new Set<(event: ChatEvent) => void>()

/**
 * Sends an event to the listeners and records it.
 *
 * @param event - what happened
 */
export function publish(event: ChatEvent): void {
  log.push({ n: ++lastSeq, event })
  if (log.length > KEPT) log.splice(0, log.length - KEPT)
  for (const listener of listeners) listener(event)
}

/**
 * Subscribes to new events.
 *
 * @param listener - called for each event
 * @returns call it to unsubscribe
 */
export function subscribe(listener: (event: ChatEvent) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * The number of the latest event.
 *
 * @returns 0 if nothing was published yet
 */
export function latestNumber(): number {
  return lastSeq
}

/**
 * The events after a given number.
 *
 * @param after - last number seen; negative returns only the starting point
 * @returns the events, the latest number and `primo`, the oldest kept, which tells the caller
 *   whether it missed some
 */
export function readFrom(after: number): { items: { n: number; event: ChatEvent }[]; ultimo: number; primo: number } {
  return {
    items: after < 0 ? [] : log.filter((entry) => entry.n > after),
    ultimo: lastSeq,
    primo: log[0]?.n ?? lastSeq + 1
  }
}
