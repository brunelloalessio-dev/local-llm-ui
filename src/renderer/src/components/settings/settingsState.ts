// What the Settings sheet and its tabs share, sliced by topic. The app provides the first slice,
// the sheet itself the other two.
import { createContext } from 'react'
import type { Notebook, PersistedState, Settings } from '../../../../shared/types'
import { useProvided } from '../chat/conversation'
import type { SettingsTab, SetSetting } from './tabs'

/** What the app hands to the Settings: what is saved and what to do with it. */
export type SettingsHost = {
  /** Settings as saved. */
  saved: Settings
  /** Receives the settings to save. */
  onSave: (settings: Partial<Settings>) => void
  /** Saves some settings at once and keeps the sheet open: used by the switches. Rejects when saving fails. */
  onSaveNow: (settings: Partial<Settings>) => Promise<void>
  /** Called with the new state after a copy is restored. */
  onImported: (state: PersistedState) => void
  /** Opens the checklist; only on the computer. */
  onCheckSetup?: () => void
  /** Shows again what is new. */
  onNews: () => void
  /** Opens «First tries». */
  onTries: () => void
}

/** The copy being edited, kept only on save. */
export type SettingsForm = {
  form: Settings
  /** Changes one setting in the form. */
  set: SetSetting
  /** Like `set`, and saves the setting at once: for switches. */
  toggle: SetSetting
  /** Applies a change to the base notebook in the form. */
  editNotebook: (patch: Partial<Notebook>) => void
}

export const SettingsHostContext = createContext<SettingsHost | null>(null)
export const SettingsFormContext = createContext<SettingsForm | null>(null)
export const SettingsTabContext = createContext<SettingsTab | null>(null)

/** @returns what is saved and what the app can do with it */
export const useSettingsHost = () => useProvided(SettingsHostContext)
/** @returns the settings being edited and how to change them */
export const useSettingsForm = () => useProvided(SettingsFormContext)
/** @returns the tab open now */
export const useSettingsTab = () => useProvided(SettingsTabContext)

/** @returns true in the window of the computer that acts as server */
export const isOnServer = () => window.lume.kind !== 'remote'
