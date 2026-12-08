// Whoever opens a sheet over the chat says how it closes: the sheet and its buttons read it from here.
import { createContext } from 'react'
import { useProvided } from '../chat/conversation'

export const CloseSheetContext = createContext<(() => void) | null>(null)

/** @returns what closes the sheet the component is in */
export const useCloseSheet = () => useProvided(CloseSheetContext)
