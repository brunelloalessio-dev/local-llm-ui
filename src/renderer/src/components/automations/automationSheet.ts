import { createContext } from 'react'
import { useProvided } from '../chat/conversation'
import { useAutomationSheet } from './useAutomationSheet'

/** What the list and the form of the automations share. */
export const AutomationSheetContext = createContext<ReturnType<typeof useAutomationSheet> | null>(null)

/** @returns the open draft, or the list, and the calls to the computer */
export const useAutomationSheetState = () => useProvided(AutomationSheetContext)
