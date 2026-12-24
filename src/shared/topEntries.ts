// Which entries stay in sight at the top of the sidebar; the others are in the «More» menu.

/** The entries of the sidebar, in the order they are shown, in sight or in the menu. */
export const HEAD_ENTRY_IDS = [
  'morning',
  'week',
  'study',
  'diary',
  'lists',
  'automations',
  'kept',
  'ledger',
  'tidy',
  'prompts'
] as const

export type HeadEntryId = (typeof HEAD_ENTRY_IDS)[number]

/** In sight for who has never chosen. */
const FIRST: HeadEntryId[] = ['morning', 'lists']

/**
 * Reads the choice kept on the device. A name this version does not know is left out.
 *
 * @param saved the text kept, or null if nothing was ever chosen
 * @returns the entries to keep in sight, in the order of the sidebar; none is a choice too
 */
export function readTopEntries(saved: string | null): HeadEntryId[] {
  if (saved === null) return FIRST
  try {
    const names: unknown = JSON.parse(saved)
    if (Array.isArray(names)) return HEAD_ENTRY_IDS.filter((id) => names.includes(id))
  } catch {
    /* unreadable: as if never chosen */
  }
  return FIRST
}

/**
 * Puts an entry in sight, or back in the menu.
 *
 * @param top the entries in sight now
 * @param id the entry
 * @param inSight where it goes
 * @returns the new choice, in the order of the sidebar
 */
export const withTopEntry = (top: HeadEntryId[], id: HeadEntryId, inSight: boolean): HeadEntryId[] =>
  HEAD_ENTRY_IDS.filter((one) => (one === id ? inSight : top.includes(one)))
