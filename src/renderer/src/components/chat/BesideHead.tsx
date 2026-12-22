import { Maximize2, X } from 'lucide-react'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'

/**
 * The top of the panel for a chat opened to the side: its title, the button that opens it in the middle and
 * the one that closes the panel.
 *
 * @returns the row, or nothing without a chat
 */
export function BesideHead() {
  const { side, sidebar } = useReadyFrame()
  const words = useLanguage().testi.chat.besidePanel
  const { chat } = side
  if (!chat) return null
  return (
    <div className="flex items-center gap-1 py-2 pl-4 pr-2">
      <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{chat.title}</h2>
      <Hint text={words.expand}>
        <button
          type="button"
          aria-label={words.expand}
          onClick={() => {
            void side.close()
            sidebar.rows.onSelect(chat.id)
          }}
          className="btn-icon"
        >
          <Maximize2 size={16} />
        </button>
      </Hint>
      <Hint text={words.close}>
        <button type="button" aria-label={words.close} onClick={() => void side.close()} className="btn-icon">
          <X size={16} />
        </button>
      </Hint>
    </div>
  )
}
