// What opens over the chat receives from the app, sliced by topic. The app provides each slice;
// the parts of `AppSheets` take only the ones they need.
import { createContext, type Dispatch, type SetStateAction } from 'react'
import type { FirstTry } from '../../../shared/firstTries'
import type { OllamaStatus, PersistedState, Settings } from '../../../shared/types'
import { useProvided } from '../components/chat/conversation'
import type { useFirstTries } from '../components/onboarding/FirstTries'
import type { ProjectData } from '../components/sidebar/ProjectSheet'
import type { useOverlays } from './useOverlays'

/** What is open over the chat, and how it opens and closes. */
export type Overlays = ReturnType<typeof useOverlays>

/** What the sheets show. */
export type SheetData = {
  /** Chats, settings and automations. */
  state: PersistedState
  /** Settings with the projects already tidied up. */
  settings: Settings
  /** True while an answer is being written. */
  busy: boolean
  /** Which first tries are done. */
  tries: ReturnType<typeof useFirstTries>
}

/** What the sheets can change in the app. */
export type SheetActions = {
  setStatus: Dispatch<SetStateAction<OllamaStatus | null>>
  /** Sets the words to search for when a chat opens. */
  setPendingSearch: (value: string) => void
  setHint: (value: string) => void
  /** Runs an operation and shows the new state. */
  mutate: (run: () => Promise<PersistedState>, follow?: boolean) => Promise<void>
  /** Takes a new state from the computer. */
  mergeSnapshot: (snapshot: PersistedState, openId?: string | null) => void
  /** Saves some settings. */
  applySettings: (patch: Partial<Settings>) => void
  startTry: (firstTry: FirstTry) => Promise<void>
}

/** The chat just deleted, and the projects. */
export type Changes = {
  deleted: { id: string; aperta: boolean } | null
  setDeleted: (value: null) => void
  undoDelete: () => Promise<void>
  /** Creates or changes a project. */
  saveProject: (id: string, data: ProjectData) => Promise<void>
  deleteProject: (id: string) => Promise<void>
}

export const OverlaysContext = createContext<Overlays | null>(null)
export const SheetDataContext = createContext<SheetData | null>(null)
export const SheetActionsContext = createContext<SheetActions | null>(null)
export const ChangesContext = createContext<Changes | null>(null)

/** @returns what is open over the chat */
export const useOpenOverlays = () => useProvided(OverlaysContext)
/** @returns chats, settings and first tries */
export const useSheetData = () => useProvided(SheetDataContext)
/** @returns what the sheets can change */
export const useSheetActions = () => useProvided(SheetActionsContext)
/** @returns the deleted chat and the projects */
export const useChanges = () => useProvided(ChangesContext)
