// The entries kept in sight at the top of the sidebar: a choice of this device, like the open folders.
import { useMemo, useSyncExternalStore } from 'react'
import { readTopEntries, withTopEntry, type HeadEntryId } from '../../../../shared/topEntries'

/** localStorage key: absent until something is chosen. */
const TOP_KEY = 'lume-top-entries'

const listeners = new Set<() => void>()

/** Subscribes to the choice. */
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** The choice as it is kept. */
const saved = () => localStorage.getItem(TOP_KEY)

/**
 * Puts an entry in sight, or back in the menu, and remembers it.
 *
 * @param id the entry
 * @param inSight where it goes
 */
export function setTopEntry(id: HeadEntryId, inSight: boolean) {
  // From what is kept, not from what is drawn: an entry this device does not have must not lose its place.
  localStorage.setItem(TOP_KEY, JSON.stringify(withTopEntry(readTopEntries(saved()), id, inSight)))
  for (const listener of listeners) listener()
}

/** @returns the entries in sight */
export function useTopEntries(): HeadEntryId[] {
  const text = useSyncExternalStore(subscribe, saved)
  return useMemo(() => readTopEntries(text), [text])
}
