import { useLanguage } from '../../language'
import { useReadyFrame } from '../../app/appFrame'
import { useWideScreen } from '../../app/useWideScreen'
import { SideChatBody } from './SideChatBody'

/**
 * The panel beside the open chat for «Ask on the side», on a window at least 900 px wide; narrower, the
 * same content opens in `SideSheet`. Closing it throws the side chat away. No props: it reads the side chat from the app.
 *
 * @returns the panel, or nothing when the window is narrow or the open chat has no side chat
 */
export function SidePanel() {
  const { side } = useReadyFrame()
  const wide = useWideScreen()
  const title = useLanguage().testi.chat.sidePanel.title
  if (!wide || !side.chat) return null
  return (
    <aside aria-label={title} className="flex min-h-0 w-[26rem] shrink-0 flex-col border-l border-white/10 bg-raised">
      <SideChatBody />
    </aside>
  )
}
