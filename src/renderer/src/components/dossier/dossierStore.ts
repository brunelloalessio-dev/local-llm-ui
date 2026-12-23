// Which project's dossier is open, for the menu of the project that opens it and the sheet that shows it.
import { useSyncExternalStore } from 'react'

let open: string | null = null
const listeners = new Set<() => void>()

/**
 * Subscribes to the open dossier.
 *
 * @param listener - called when it changes
 * @returns the unsubscribe
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Opens the dossier of a project, or closes it. @param projectId - the project, or null to close */
export function showDossier(projectId: string | null): void {
  open = projectId
  for (const listener of listeners) listener()
}

/** @returns the project whose dossier is open, or null */
export const useOpenDossier = (): string | null => useSyncExternalStore(subscribe, () => open)
