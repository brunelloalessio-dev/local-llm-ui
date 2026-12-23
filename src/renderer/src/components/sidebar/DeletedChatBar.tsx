import { useEffect } from 'react'
import { useLanguage } from '../../language'
import { useLatest } from '../../app/useLatest'
import { useSidebarHidden } from './sidebarHiddenStore'

/** Milliseconds: enough to notice that the wrong chat was deleted. */
const DURATION = 8000

/**
 * The little bar that offers to undo a deletion, and goes away on its own.
 *
 * @param props.onUndo brings the chat back
 * @param props.onExpire called when the time is up
 * @returns the floating bar
 */
export function DeletedChatBar({ onUndo, onExpire }: { onUndo: () => void; onExpire: () => void }) {
  const words = useLanguage().testi.barra
  // A ref, so that a new onExpire on each render does not restart the countdown.
  const expire = useLatest(onExpire)
  // In the middle of the chat, which starts after the sidebar when there is one.
  const beside = useSidebarHidden() ? '' : 'md:left-[268px]'

  useEffect(() => {
    const timer = window.setTimeout(() => expire.current(), DURATION)
    return () => window.clearTimeout(timer)
  }, [expire])

  return (
    // Above the phone drawer too, which is where chats get deleted.
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+10rem)] z-60 flex justify-center px-3 ${beside}`}
    >
      <div
        role="status"
        data-above-sheets
        className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/20 bg-overlay py-1 pl-4 pr-1.5 text-sm text-white shadow-xl"
      >
        <span>{words.eliminata}</span>
        <button
          type="button"
          onClick={onUndo}
          className="min-h-9 py-1 text-sm press rounded-full px-3 font-medium text-cream hover:bg-white/10"
        >
          {words.annullaElimina}
        </button>
      </div>
    </div>
  )
}
