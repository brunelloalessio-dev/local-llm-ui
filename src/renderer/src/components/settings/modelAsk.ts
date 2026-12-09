import { createContext } from 'react'
import { useProvided } from '../chat/conversation'

/**
 * The delete confirmation shared by the rows of installed models.
 * `asking` is the model waiting for yes or no, empty when none is.
 */
export type ModelAsk = {
  /** Model name waiting for confirmation, or empty. */
  asking: string
  /** Starts or clears the confirmation. */
  setAsking: (name: string) => void
  /** Deletes that model and reads the list again. */
  remove: (name: string) => void
}

export const ModelAskContext = createContext<ModelAsk | null>(null)

/** @returns the delete confirmation of the model list around this row */
export const useModelAsk = () => useProvided(ModelAskContext)
