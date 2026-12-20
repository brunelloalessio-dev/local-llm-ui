import { useLanguage } from '../../language'
import { useReadyFrame } from '../../app/appFrame'
import { useWideScreen } from '../../app/useWideScreen'
import { Modal } from '../common/Modal'
import { SideChatBody } from './SideChatBody'

/**
 * «Ask on the side» on a phone or a window narrower than 900 px: a tall sheet from the bottom, with the chat
 * still showing, darkened, above it. «Close», Escape or a touch outside throw the side chat away.
 * No props: it reads the side chat from the app.
 *
 * ! The class sheet-panel tells the chat that a sheet is open, so its find shortcut stays off.
 *
 * @returns the sheet, or nothing when the window is wide or the open chat has no side chat
 */
export function SideSheet() {
  const { side } = useReadyFrame()
  const wide = useWideScreen()
  const title = useLanguage().testi.chat.sidePanel.title
  if (wide || !side.chat) return null
  return (
    <div className="sheet-shade fixed inset-0 z-40 flex items-end justify-center bg-black/70">
      <Modal label={title} onClose={side.close}>
        <div className="sheet-panel app-no-drag flex h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-raised pb-[env(safe-area-inset-bottom)] shadow-2xl">
          <div aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-white/20" />
          <SideChatBody />
        </div>
      </Modal>
    </div>
  )
}
