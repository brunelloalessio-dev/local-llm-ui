import { createContext } from 'react'
import { useProvided } from '../chat/conversation'
import type { useLedger } from './useLedger'

/** What the pieces of the ledger share: the lines, what is chosen, today, and what opens a document. */
export const LedgerViewContext = createContext<ReturnType<typeof useLedger> | null>(null)

/** @returns the ledger around */
export const useLedgerView = () => useProvided(LedgerViewContext)
