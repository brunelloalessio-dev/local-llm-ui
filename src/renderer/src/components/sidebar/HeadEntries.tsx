import { useState } from 'react'
import type { HeadEntryId } from '../../../../shared/topEntries'
import { useHeadEntries } from './useHeadEntries'
import { HEAD_ENTRY } from './menuStyles'
import { MoreEntries } from './MoreEntries'
import { useTopEntries } from './topEntriesStore'

/**
 * The entries at the top of the sidebar: the ones kept in sight, then «More» with the others. No props.
 *
 * @returns the rows
 */
export function HeadEntries() {
  const entries = useHeadEntries()
  const chosen = useTopEntries()
  // ! While the menu is open the rows stay as they were: one more would push the menu down, under the pointer.
  const [held, setHeld] = useState<HeadEntryId[] | null>(null)
  const top = held ?? chosen
  return (
    <div className="max-md:mt-1">
      {entries
        .filter((entry) => top.includes(entry.id))
        .map(({ id, icon: Icon, label, count, run }) => (
          <button key={id} type="button" onClick={run} className={HEAD_ENTRY}>
            <Icon size={16} strokeWidth={1.75} />
            <span className="truncate">{label}</span>
            {count && <span className="ml-auto text-xs tabular-nums text-white/70">{count}</span>}
          </button>
        ))}
      <MoreEntries entries={entries} onOpenChange={(open) => setHeld(open ? chosen : null)} />
    </div>
  )
}
