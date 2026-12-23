import { useContext, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { CodingChange } from '../../../../shared/codingRewind'
import { useLanguage } from '../../language'
import { DoubtsContext } from './doubts'
import { DiffView } from './DiffView'

/**
 * One changed file: its name with the lines added and removed, «Undo», and the diff when opened.
 *
 * @param props.change the file
 * @param props.onUndo puts it back as it was before the chat
 * @returns the row
 */
export function ChangeRow({ change, onUndo }: { change: CodingChange; onUndo: () => void }) {
  const words = useLanguage().testi.coding.changes
  // With a doubt inside, it is open from the start.
  const [open, setOpen] = useState(useContext(DoubtsContext) !== null)
  return (
    <li className="rounded-xl border border-white/10 p-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left text-sm hover:bg-white/10"
        >
          <ChevronRight size={15} className={`shrink-0 ${open ? 'rotate-90' : ''}`} aria-hidden="true" />
          <span className="min-w-0 break-all">{change.path}</span>
          <span className="ml-auto shrink-0 text-xs">
            <span className="text-emerald-400">+{change.added}</span>{' '}
            <span className="text-red-300">−{change.removed}</span>
          </span>
        </button>
        <button
          type="button"
          aria-label={words.undoFile(change.path)}
          disabled={change.problem !== undefined}
          onClick={onUndo}
          className="btn btn-outline shrink-0 disabled:opacity-50"
        >
          {words.undo}
        </button>
      </div>
      {change.problem && <p className="px-1 pt-1 text-xs text-amber-100/80">{words[change.problem]}</p>}
      {open && change.diff && (
        <div className="mt-2 max-h-96 overflow-auto rounded-lg bg-surface py-2 text-code">
          <DiffView diff={change.diff} />
        </div>
      )}
    </li>
  )
}
