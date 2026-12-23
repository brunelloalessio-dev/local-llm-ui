import { useLanguage } from '../../language'
import { useReadyFrame } from '../../app/appFrame'
import { useWideScreen } from '../../app/useWideScreen'
import { useRevisionPanel } from './revisionOpen'
import { SideChatBody } from './SideChatBody'
import { useOpenWriting } from '../writing/writingStore'

/**
 * The panel beside the open chat, on a window at least 900 px wide: a question asked on the side, or another
 * chat opened there. Narrower, only the side question is left, in `SideSheet`. No props: it reads the chat of
 * the panel from the app.
 *
 * @returns the panel, or nothing when the window is narrow or there is no chat for it
 */
export function SidePanel() {
  const { side } = useReadyFrame()
  const wide = useWideScreen()
  const { openId } = useRevisionPanel()
  const words = useLanguage().testi.chat
  const writing = useOpenWriting()
  // A text, a revision or a comparison takes the same place: three columns would leave no room for the chat.
  if (!wide || !side.chat || openId || writing) return null
  return (
    <aside
      aria-label={side.kind === 'beside' ? words.besidePanel.region(side.chat.title) : words.sidePanel.title}
      className="flex min-h-0 w-[min(26rem,32vw)] shrink-0 flex-col border-l border-white/10 bg-raised"
    >
      <SideChatBody />
    </aside>
  )
}
