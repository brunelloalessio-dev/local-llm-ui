// What the sheet of the first things to try receives from the app, apart from the settings.
import { createContext } from 'react'
import type { FirstTry, FirstTryId } from '../../../../shared/firstTries'
import { useProvided } from '../chat/conversation'

/** The first steps: which are done and what can be asked about them. */
export type FirstTriesState = {
  /** Ids of the steps done. */
  done: Set<FirstTryId>
  /** Called when a phone has connected. */
  onPhoneConnected: () => void
  /** Starts a step by writing its request. */
  onTry: (entry: FirstTry) => void
  /** Reopens the checklist; only on the computer. */
  onCheckSetup?: () => void
}

export const FirstTriesContext = createContext<FirstTriesState | null>(null)

/** @returns the steps done and what to do with them */
export const useFirstTriesState = () => useProvided(FirstTriesContext)
