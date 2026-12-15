// The documents of the projects as the screens see them (names and lengths, never the text), and which
// project's documents sheet is open. Shared by the folder row, the project menu and the sheet.
import { useEffect, useSyncExternalStore } from 'react'
import type { ProjectDocumentInfo } from '../../../../shared/projectDocuments'

/** The lists by project id, or null before the first reading. */
let lists: Record<string, ProjectDocumentInfo[]> | null = null
/** The project whose documents sheet is open. */
let openProject: string | null = null
let reading: Promise<void> | null = null
const listeners = new Set<() => void>()

/** Tells every screen that something changed. */
function changed(): void {
  for (const listener of listeners) listener()
}

/**
 * Subscribes to the lists and to the open sheet.
 *
 * @param listener - called when either changes
 * @returns the unsubscribe
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Reads the lists again from the computer. Two calls at once share one reading.
 *
 * @returns when the lists are fresh
 */
export function refreshProjectDocuments(): Promise<void> {
  if (!window.lume.documentiProgetti) return Promise.resolve()
  reading ??= window.lume
    .documentiProgetti()
    .then((value) => {
      lists = value && typeof value === 'object' ? value : {}
      changed()
    })
    .catch(() => undefined)
    .finally(() => {
      reading = null
    })
  return reading
}

/**
 * The documents of every project, read again when `trigger` changes and when the window comes back to the front.
 *
 * @param trigger - something that changes with the projects
 * @returns the lists by project id, empty before the first reading
 */
export function useProjectDocuments(trigger: unknown): Record<string, ProjectDocumentInfo[]> {
  const value = useSyncExternalStore(subscribe, () => lists)
  useEffect(() => {
    void refreshProjectDocuments()
  }, [trigger])
  useEffect(() => {
    /** Reads again when Fioca comes back to the front: another screen may have changed them. */
    const onFocus = () => void refreshProjectDocuments()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])
  return value ?? {}
}

/**
 * Opens the documents sheet of a project, or closes it.
 *
 * @param projectId - the project, or null to close
 */
export function showProjectDocuments(projectId: string | null): void {
  openProject = projectId
  changed()
}

/** @returns the project whose documents sheet is open, or null */
export const useOpenDocuments = (): string | null => useSyncExternalStore(subscribe, () => openProject)

/**
 * The documents of every project as last read, without reading them again: for the many rows that only
 * show them, while one `useProjectDocuments` keeps them fresh.
 *
 * @returns the lists by project id, empty before the first reading
 */
export const useDocumentLists = (): Record<string, ProjectDocumentInfo[]> =>
  useSyncExternalStore(subscribe, () => lists) ?? {}
