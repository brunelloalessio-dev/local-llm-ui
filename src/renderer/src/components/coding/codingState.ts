// What the Coding parts of the screen can ask of the app, and which half of the sidebar is shown.
import { createContext, useSyncExternalStore } from 'react'
import type { CodingResult } from '../../../../shared/codingApi'
import { useProvided } from '../chat/conversation'

/** The Coding actions, put in terms of what the app can do. */
export type CodingCommands = {
  /** Runs a step on a repository or a coding chat and shows the new state; gives back what went wrong, empty if nothing. */
  run: (call: () => Promise<CodingResult>) => Promise<string>
  /** Opens a new coding chat on a repository. */
  onNewChat: (repoId: string) => void
}

export const CodingContext = createContext<CodingCommands | null>(null)
/** @returns the Coding actions */
export const useCoding = () => useProvided(CodingContext)

const VIEW_KEY = 'lume-coding-view'
let codingView = typeof localStorage !== 'undefined' && localStorage.getItem(VIEW_KEY) === '1'
const listeners = new Set<() => void>()

/**
 * Shows the repositories (true) or the chats (false) in the sidebar, and remembers it on this device.
 *
 * @param on - true for the repositories
 */
export function setCodingView(on: boolean): void {
  if (on === codingView) return
  codingView = on
  localStorage.setItem(VIEW_KEY, on ? '1' : '0')
  for (const listener of listeners) listener()
}

/**
 * Subscribes to the half of the sidebar shown.
 *
 * @param listener - called when it changes
 * @returns the unsubscribe
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** @returns true while the sidebar shows the repositories */
export const useCodingView = (): boolean => useSyncExternalStore(subscribe, () => codingView)
