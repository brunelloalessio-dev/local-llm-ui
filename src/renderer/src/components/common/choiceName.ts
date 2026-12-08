// The name of a drop-down is already written next to it: the row that writes it also hands it to the control.
import { createContext } from 'react'
import { useProvided } from '../chat/conversation'

/** What a drop-down takes from the place it sits in. */
export type ChoiceName = {
  /** What is being chosen, for screen readers. */
  label: string
  /** Takes the whole width. */
  wide?: boolean
}

export const ChoiceNameContext = createContext<ChoiceName | null>(null)

/** @returns the name of the choice and how wide it is drawn */
export const useChoiceName = () => useProvided(ChoiceNameContext)
