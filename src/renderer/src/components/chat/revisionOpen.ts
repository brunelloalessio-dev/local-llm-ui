// Which revision is open in the panel beside the chat. The chat screen provides it; the card and the panel read it.
import { createContext } from 'react'
import { useProvided } from './conversation'

/** The answer whose revision is open, and how to open or close it. */
export type RevisionPanelState = { openId: string | null; setOpenId: (id: string | null) => void }

/** The value of `openId` when the panel shows «What I decided so far» instead of a revision. */
export const DECISIONS_PANEL = 'decisions'

/** The value of `openId` when the panel compares the two attached documents. */
export const COMPARE_PANEL = 'compare'

/** `openId` is this and the id of an answer when that answer is open to read on the whole screen. */
export const READING_PREFIX = 'read:'

export const RevisionPanelContext = createContext<RevisionPanelState | null>(null)

/** @returns the state of the panel beside the chat */
export const useRevisionPanel = () => useProvided(RevisionPanelContext)
