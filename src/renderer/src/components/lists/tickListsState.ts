// The lists to tick as every screen sees them, and how a change reaches the computer.
import { createContext } from 'react'
import type { TickList } from '../../../../shared/tickList'
import type { AutomationResult, PersistedState } from '../../../../shared/types'
import { useProvided } from '../chat/conversation'

/** The lists, and a way to run an operation on them that brings the new state back. */
export type TickListsState = {
  lists: TickList[]
  /** Runs the operation and applies the state it returns; gives back what went wrong, empty if nothing. */
  run: (call: () => Promise<AutomationResult>) => Promise<string>
}

export const TickListsContext = createContext<TickListsState | null>(null)

/** @returns the lists and how to change them */
export const useTickLists = () => useProvided(TickListsContext)

/**
 * The value of the context, made by the app from its state.
 *
 * @param lists - the lists of the state
 * @param mergeSnapshot - applies a state returned by the computer
 * @returns the value
 */
export function tickListsHandlers(lists: TickList[], mergeSnapshot: (state: PersistedState) => void): TickListsState {
  return {
    lists,
    run: async (call) => {
      try {
        const result = await call()
        mergeSnapshot(result.state)
        return result.ok ? '' : result.errore || ''
      } catch (error) {
        return error instanceof Error ? error.message : String(error)
      }
    }
  }
}
