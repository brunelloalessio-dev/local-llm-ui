// How many attachments are still being read: while one is, the message does not leave without it.
import { useSyncExternalStore } from 'react'

let pending = 0
const listeners = new Set<() => void>()

/** Tells who is watching that the count changed. */
const notify = (): void => listeners.forEach((listener) => listener())

/**
 * Runs the reading of some files, holding the message back until it ends.
 *
 * @param read reads them and attaches them
 * @returns when they are in the message, or refused
 */
export async function whileReading(read: () => Promise<void>): Promise<void> {
  pending++
  notify()
  try {
    await read()
  } finally {
    pending--
    notify()
  }
}

/** @returns true while a file is being read */
export const isReading = (): boolean => pending > 0

/**
 * Subscribes to the count.
 *
 * @param listener called when it changes
 * @returns the unsubscribe
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** @returns true while a file is being read, for the send button */
export const useReading = (): boolean => useSyncExternalStore(subscribe, isReading)
