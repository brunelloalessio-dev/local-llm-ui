import { Star } from 'lucide-react'
import { listBookmarks } from '../../../../shared/bookmarks'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { usePopover } from '../common/usePopover'
import { useOpenChat } from './conversation'

/**
 * A chip in the bar above the chat with the star and how many bookmarks the open chat has. It opens a
 * small menu with their first words; a pick scrolls to that message. No props: it reads the open chat.
 *
 * @returns the chip, or nothing when the chat has no bookmark
 */
export function BookmarksChip() {
  const { conversation } = useOpenChat()
  const labels = useLanguage().testi.chat
  const { open, setOpen, box } = usePopover()
  const marks = conversation ? listBookmarks([conversation]) : []
  if (marks.length === 0) return null
  return (
    <div ref={box} className="app-no-drag relative">
      <Hint text={labels.bookmarksHere}>
        <button
          type="button"
          aria-label={labels.bookmarksHere}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="btn btn-ghost press gap-1.5"
        >
          <Star size={16} aria-hidden="true" />
          <span className="tabular-nums">{marks.length}</span>
        </button>
      </Hint>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-1 w-72 rounded-xl border border-white/10 bg-overlay p-1 shadow-xl"
        >
          {marks.map((mark) => (
            <button
              key={mark.messageId}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                document
                  .getElementById(`msg-${mark.messageId}`)
                  ?.scrollIntoView({ block: 'center', behavior: 'smooth' })
              }}
              className="block w-full truncate rounded-lg px-2 py-2 text-left text-sm text-white hover:bg-white/10"
            >
              {mark.text}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
