// What the library of prompts, the «/» menu and the quick jump receive from the app.
import { createContext } from 'react'
import type { SavedPrompt } from '../../../../shared/prompts'
import type { PersistedState } from '../../../../shared/types'
import { useProvided } from '../chat/conversation'

/** The saved prompts and what can be done with them. */
export type PromptsState = {
  /** Saved prompts, in the order they were created. */
  prompts: SavedPrompt[]
  /** Puts the text in the message box, closes what is open and focuses the box. */
  onUse: (text: string) => void
  /** Opens the sheet where they are written and changed. */
  onManage: () => void
  /** Receives the new state after each operation. */
  onState: (state: PersistedState) => void
}

export const PromptsContext = createContext<PromptsState | null>(null)

/** @returns the saved prompts and what can be done with them */
export const usePrompts = () => useProvided(PromptsContext)
