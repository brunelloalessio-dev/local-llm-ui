import { useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Search, X } from 'lucide-react'
import { useLanguage } from '../../language'
import { Modal } from '../common/Modal'
import { Hint } from '../common/Hint'
import { FindBar } from '../common/FindBar'
import { commandKeys } from '../common/shortcutKeys'
import { DocumentFindContext } from './useDocumentFind'

/**
 * The full window over the chat, with a bar on top. Escape and the cross close it. Inside a `DocumentFind` it also has
 * the lens and the find bar.
 *
 * ! The class sheet-panel tells the chat that something is open, so its find shortcut stays off.
 *
 * @param props.title name of what is shown
 * @param props.onClose closes it
 * @param props.children the content, under the bar
 * @returns the window, drawn on the body of the page
 */
export function ViewerFrame({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { setup: labels, chat } = useLanguage().testi
  const find = useContext(DocumentFindContext)
  return createPortal(
    <Modal label={title} onClose={onClose}>
      <div className="sheet-panel app-no-drag fixed inset-0 z-50 flex flex-col bg-surface pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-white">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-2 md:pl-24">
          <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>
          {find && (
            <Hint text={chat.viewer.find} keys={commandKeys('F')}>
              <button
                type="button"
                onClick={() => find.setOpen(!find.open)}
                className={`btn-icon ${find.open ? 'bg-white/10' : ''}`}
                aria-label={chat.viewer.find}
                aria-pressed={find.open}
              >
                <Search size={18} />
              </button>
            </Hint>
          )}
          <Hint text={labels.close} keys="Esc">
            <button type="button" onClick={onClose} className="btn-icon" aria-label={labels.close}>
              <X size={18} />
            </button>
          </Hint>
        </div>
        {find?.open && (
          // The first Escape is for the search, wherever the cursor is.
          <div data-escape-first data-find-row className="flex border-b border-white/10 px-2 py-1 md:px-4">
            <FindBar />
          </div>
        )}
        {children}
      </div>
    </Modal>,
    document.body
  )
}
