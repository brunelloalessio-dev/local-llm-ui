import { changeCount } from '../../../../shared/revision'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useRevisionPanel } from './revisionOpen'

/**
 * The card under an answer in which the model revised a text: how many changes and a button that
 * opens the panel beside the chat, where each one is accepted or rejected.
 *
 * @param props.message the answer carrying the revision
 * @returns the card, or nothing if the message has no revision
 */
export function RevisionCard({ message }: { message: UiMessage }) {
  const words = useLanguage().testi.revision
  const { openId, setOpenId } = useRevisionPanel()
  const revision = message.revision
  if (!revision) return null
  const open = openId === message.id
  return (
    <div className="mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{revision.name || words.title}</span>
        <span className="block text-xs text-white/70">{words.card(changeCount(revision))}</span>
      </div>
      <button
        type="button"
        onClick={() => setOpenId(open ? null : message.id)}
        aria-expanded={open}
        className="btn btn-outline"
      >
        {open ? words.close : words.open}
      </button>
    </div>
  )
}
