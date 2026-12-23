import { createContext } from 'react'
import type { Dossier, Source } from '../../../../shared/dossier'
import { useProvided } from '../chat/conversation'

/** What the pieces of a dossier share: the page, today, and what opens a document (null where it cannot be opened). */
export const DossierViewContext = createContext<{
  dossier: Dossier
  now: Date
  open: ((source: Source) => void) | null
} | null>(null)

/** @returns the dossier around */
export const useDossierView = () => useProvided(DossierViewContext)
