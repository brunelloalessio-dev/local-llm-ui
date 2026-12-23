import { createContext } from 'react'
import { useProvided } from '../chat/conversation'
import type { ProjectDocumentPlace } from '../chat/useCitation'
import type { useMorning } from './useMorning'

/** What the parts of the morning sheet share: the page and what opens a document. */
export const MorningContext = createContext<
  (ReturnType<typeof useMorning> & { open: (place: ProjectDocumentPlace) => void }) | null
>(null)

/** @returns the page around */
export const useMorningPage = () => useProvided(MorningContext)
