// What the sheet of the automations and its rows receive from the app.
import { createContext } from 'react'
import type { Automation } from '../../../../shared/automations'
import type { AutomationProposal } from '../../../../shared/automationProposal'
import type { Conversation, Notebook, PersistedState } from '../../../../shared/types'
import { useProvided } from '../chat/conversation'

/** The automations and what can be done with them. */
export type AutomationsState = {
  /** Saved automations. */
  automations: Automation[]
  /** All notebooks, to offer the projects. */
  notebooks: Notebook[]
  /** From a phone without the code you can look and try, but not change. */
  readOnly: boolean
  /** True while an answer is being written. */
  busy: boolean
  /** A proposal from the chat to open in the form, if any. */
  seed: AutomationProposal | null
  /** The chats, from which the history of each automation is read. */
  chats: Conversation[]
  /** Opens the chat of an earlier run. */
  onOpenRun: (chatId: string) => void
  /** Until when the automations are paused, in milliseconds; 0 or past: not paused. */
  pausedUntil: number
  /** Pauses them until this moment, or resumes them with 0. */
  onPause: (until: number) => void
  /** Receives the new state after each operation. */
  onState: (state: PersistedState) => void
  /** Opens the chat where the test run is writing. */
  onOpenChat: (chatId: string, state: PersistedState) => void
}

export const AutomationsContext = createContext<AutomationsState | null>(null)

/** @returns the automations and what can be done with them */
export const useAutomations = () => useProvided(AutomationsContext)
