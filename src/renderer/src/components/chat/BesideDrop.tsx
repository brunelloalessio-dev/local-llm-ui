import { PanelRight } from 'lucide-react'
import { opensBeside } from '../../../../shared/sideChat'
import { useReadyFrame } from '../../app/appFrame'
import { useWideScreen } from '../../app/useWideScreen'
import { useLanguage } from '../../language'
import { useChatDrop, useDraggedChat } from '../sidebar/chatDrag'

/**
 * The right edge of the chat while a chat of the list is being dragged: letting it go there opens it to the side.
 * No props: it reads the chats from the app.
 *
 * @returns the edge, or nothing when no chat is dragged, there is no room for two, or that one cannot go there
 */
export function BesideDrop() {
  const { side, state } = useReadyFrame()
  const words = useLanguage().testi.barra
  const wide = useWideScreen()
  const dragged = useDraggedChat()
  const { over, handlers } = useChatDrop(side.openBeside)
  const chat = dragged && state.conversations.find((item) => item.id === dragged)
  if (!wide || !chat || !opensBeside(chat, state.activeId)) return null
  return (
    <div
      {...handlers}
      data-testid="beside-drop"
      className={`absolute inset-y-2 right-2 z-30 grid w-64 place-items-center rounded-2xl border-2 border-dashed ${
        over ? 'border-cream bg-overlay' : 'border-white/20 bg-raised'
      }`}
    >
      {/* The words take no part in the drag: only the edge does. */}
      <p className="pointer-events-none flex items-center gap-2 text-sm">
        <PanelRight size={16} aria-hidden="true" />
        {words.aLato}
      </p>
    </div>
  )
}
