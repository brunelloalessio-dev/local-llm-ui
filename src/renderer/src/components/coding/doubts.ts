// The doubts of the model about the changes of a coding chat: kept while Fioca is open, so correcting one does not lose
// the others.
import { createContext, useState, type ReactNode } from 'react'
import type { CodingChange } from '../../../../shared/codingRewind'
import { doubtsStanding, type DiffDoubt, type DiffReview } from '../../../../shared/diffReview'

/** A reading, and whether a doubt of it was taken away: «no mistakes» would not be true any more. */
type Kept = DiffReview & { dropped?: boolean }
/** The last reading of each chat. */
const kept = new Map<string, Kept>()

/** Whether two are the same doubt: its row may have a new number, but not other words than those it was born with. */
const sameDoubt = (one: DiffDoubt, other: DiffDoubt) =>
  one.path === other.path && (one.born ?? one.row) === (other.born ?? other.row)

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
  const keep = (next: Kept) => {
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
      // One that failed says why, and leaves what was found before.
      // ! Asked again now: a doubt may have been taken away while the model was reading.
      const before = kept.get(conversationId)
      keep(next.error && !next.doubts.length ? { ...before, ...next, doubts: before?.doubts ?? [] } : next)
    },
    /** Takes a doubt away. */
    drop: (doubt: DiffDoubt) =>
      keep({ ...review, doubts: (review?.doubts ?? []).filter((one) => !sameDoubt(one, doubt)), dropped: true })
  }
}

/** For the diff of a file: what goes under one of its rows, if anything does. */
export const DoubtsContext = createContext<{ under: (row: string) => ReactNode } | null>(null)
