// How the figures of one bill open its document.
import { createContext } from 'react'
import type { CitedPlace } from './useCitation'

/** The document of the bill, where a page of it is, and what opens it. */
export type BillOpen = {
  document: string
  place: (page: number | null) => CitedPlace | null
  open: (place: CitedPlace) => void
}

export const BillOpenContext = createContext<BillOpen | null>(null)
