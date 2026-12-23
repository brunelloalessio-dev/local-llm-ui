// Which book is open to be reviewed, for the list of the documents that opens it and the sheet that shows it.
import { useSyncExternalStore } from 'react'

/** A book: its project, and its name among the documents. */
export type OpenBook = { projectId: string; name: string }

let open: OpenBook | null = null
const listeners = new Set<() => void>()

/** Hears when the book changes. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Opens a book, or closes the sheet. @param book - the book, or null to close */
export function showReview(book: OpenBook | null): void {
  open = book
  for (const listener of listeners) listener()
}

/** @returns the book open now, or null */
export const useOpenBook = (): OpenBook | null => useSyncExternalStore(subscribe, () => open)
