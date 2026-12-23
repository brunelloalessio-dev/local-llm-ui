// The doubts of the model about the changes of a coding chat: kept while Fioca is open, so correcting one does not lose
// the others.
import { createContext, useState, type ReactNode } from 'react'
import type { CodingChange } from '../../../../shared/codingRewind'
import { doubtsStanding, type DiffDoubt, type DiffReview } from '../../../../shared/diffReview'

/** The last reading of each chat. */
const kept = new Map<string, DiffReview>()

/**
 * The doubts about the changes on screen.
 *
 * @param conversationId - the coding chat
 * @param files - its changes as they are now
 * @returns those still about a line that is there, whether the model is reading, what it said, and the commands
 */
export function useDoubts(conversationId: string, files: CodingChange[]) {
  const [review, setReview] = useState(() => kept.get(conversationId) ?? null)
  const [reading, setReading] = useState(false)

  /** Keeps a reading, and shows it. */
  const keep = (next: DiffReview) => {
    kept.set(conversationId, next)
    setReview(next)
  }

  return {
    doubts: doubtsStanding(review?.doubts ?? [], files),
    review,
    reading,
    read: async () => {
      setReading(true)
      const next = await window.lume
        .rileggiModifiche(conversationId)
        .catch((error: unknown): DiffReview => ({ doubts: [], error: error instanceof Error ? error.message : '' }))
      setReading(false)
      keep(next)
    },
    /** Takes a doubt away. */
    drop: (doubt: DiffDoubt) => keep({ ...review, doubts: (review?.doubts ?? []).filter((one) => one !== doubt) })
  }
}

/** For the diff of a file: what goes under one of its rows, if anything does. */
export const DoubtsContext = createContext<{ under: (row: string) => ReactNode } | null>(null)
