// Which revision is open in the panel beside the chat. The chat screen provides it; the card and the panel read it.
import { createContext } from 'react'
import { useProvided } from './conversation'

/** The answer whose revision is open, and how to open or close it. */
export type RevisionPanelState = { openId: string | null; setOpenId: (id: string | null) => void }

export const RevisionPanelContext = createContext<RevisionPanelState | null>(null)

/** @returns the state of the panel beside the chat */
export const useRevisionPanel = () => useProvided(RevisionPanelContext)
