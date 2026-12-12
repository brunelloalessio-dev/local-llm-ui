// The repositories as the screens see them, read from the computer and shared by sidebar and header.
import { useEffect, useSyncExternalStore } from 'react'
import type { RepoView } from '../../../../shared/coding'

let repos: RepoView[] | null = null
let reading: Promise<void> | null = null
const listeners = new Set<() => void>()

/**
 * Reads the repositories again: branch and changes come from git, so this follows what the model did.
 * Two calls at once share one reading.
 *
 * @returns when the list is fresh
 */
export function refreshRepos(): Promise<void> {
  if (!window.lume.leggiRepo) return Promise.resolve()
  reading ??= window.lume
    .leggiRepo()
    .then((list) => {
      repos = Array.isArray(list) ? list : []
      for (const listener of listeners) listener()
    })
    .catch(() => undefined)
    .finally(() => {
      reading = null
    })
  return reading
}

/**
 * Subscribes to the list.
 *
 * @param listener - called when it changes
 * @returns the unsubscribe
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * The repositories, read again whenever `trigger` changes and when the window comes back to the front.
 *
 * @param trigger - something that changes after a step (for example how many steps the chats hold)
 * @returns the list, or null before the first reading
 */
export function useRepos(trigger: unknown): RepoView[] | null {
  const list = useSyncExternalStore(subscribe, () => repos)
  useEffect(() => {
    void refreshRepos()
  }, [trigger])
  useEffect(() => {
    /** Reads again when Fioca comes back to the front: git may have changed meanwhile. */
    const onFocus = () => void refreshRepos()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])
  return list
}

/**
 * A number that changes when a coding chat does a step or a coding chat is added: cheap to compute
 * at every token, and it does not change with the text being written.
 *
 * @param conversations - the chats
 * @returns the count
 */
export function codingSteps(conversations: { repoId?: string; codingLog?: unknown[] }[]): number {
  let count = 0
  for (const chat of conversations) if (chat.repoId) count += 1 + (chat.codingLog?.length ?? 0)
  return count
}
