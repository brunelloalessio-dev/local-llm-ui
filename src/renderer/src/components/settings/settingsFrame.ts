// The slice the Settings sheet uses for its own chrome: which tab is open, the Python warning
// and how to save. The tabs read the form from SettingsFormContext, not from here.
import { createContext, type Dispatch, type SetStateAction } from 'react'
import type { Settings } from '../../../../shared/types'
import { useProvided } from '../chat/conversation'
import type { SettingsTab } from './tabs'

/** What the sheet's frame needs besides the form being edited. */
export type SettingsFrame = {
  tab: SettingsTab
  setTab: Dispatch<SetStateAction<SettingsTab>>
  pythonMsg: string
  /** What is typed in the search field. */
  query: string
  setQuery: Dispatch<SetStateAction<string>>
  setPythonMsg: Dispatch<SetStateAction<string>>
  /** Digest time as it was when the sheet opened. */
  digestAtOpen: string
  onSave: (settings: Partial<Settings>) => void
  /** True when the last switch could not be saved and went back. */
  saveFailed: boolean
  /** True when text was typed and not saved yet: closing asks first. */
  unsaved: boolean
}

export const SettingsFrameContext = createContext<SettingsFrame | null>(null)

/** @returns the tab, the Python warning and how to save */
export const useSettingsFrame = () => useProvided(SettingsFrameContext)
