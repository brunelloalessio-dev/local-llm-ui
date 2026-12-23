import { createContext } from 'react'
import type { PaperCard } from '../../../../shared/paper'
import { useProvided } from './conversation'
import type { usePaper } from './usePaper'

/** What the pieces of the card of a paper share: what was read, and the state of its fields. */
export const PaperViewContext = createContext<(ReturnType<typeof usePaper> & { card: PaperCard }) | null>(null)

/** @returns the paper on the card around, and what changes it */
export const usePaperView = () => useProvided(PaperViewContext)
