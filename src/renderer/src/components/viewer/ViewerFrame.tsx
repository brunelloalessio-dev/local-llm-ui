import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useLanguage } from '../../language'
import { Modal } from '../common/Modal'
import { Hint } from '../common/Hint'

/**
 * The full window over the chat, with a bar on top. Escape and the cross close it.
 *
 * ! The class sheet-panel tells the chat that something is open, so its find shortcut stays off.
 *
 * @param props.title name of what is shown
 * @param props.onClose closes it
 * @param props.children the content, under the bar
 * @returns the window, drawn on the body of the page
 */
export function ViewerFrame({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const labels = useLanguage().testi.setup
  return createPortal(
    <Modal label={title} onClose={onClose}>
      <div className="sheet-panel app-no-drag fixed inset-0 z-50 flex flex-col bg-surface pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-white">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-2 md:pl-24">
          <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>
          <Hint text={labels.close} keys="Esc">
            <button type="button" onClick={onClose} className="btn-icon" aria-label={labels.close}>
              <X size={18} />
            </button>
          </Hint>
        </div>
        {children}
      </div>
    </Modal>,
    document.body
  )
}
