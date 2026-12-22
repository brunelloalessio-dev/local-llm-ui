import { useLanguage } from '../../language'
import { useReadyFrame } from '../../app/appFrame'
import { useWideScreen } from '../../app/useWideScreen'
import { DrawerSheet } from '../common/DrawerSheet'
import { SideChatBody } from './SideChatBody'

/**
 * «Ask on the side» on a phone or a window narrower than 900 px: a tall sheet from the bottom, with the chat
 * still showing, darkened, above it. «Close», Escape, a touch outside or pulling it down throw the side chat away.
 * No props: it reads the side chat from the app.
 *
 * @returns the sheet, or nothing when the window is wide or the open chat has no side chat
 */
export function SideSheet() {
  const { side } = useReadyFrame()
  const wide = useWideScreen()
  const title = useLanguage().testi.chat.sidePanel.title
  if (wide || !side.chat) return null
  return (
    // Its own sheet for each side chat: one that slid away does not hide the next.
    <DrawerSheet key={side.chat.id} label={title} onClose={side.close}>
      <div className="flex h-[85dvh] min-h-0 flex-col">
        <SideChatBody />
      </div>
    </DrawerSheet>
  )
}
