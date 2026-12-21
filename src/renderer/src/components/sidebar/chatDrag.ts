// Dragging a chat of the list onto a project folder (or back out of one) with the mouse.
// The phone has no mouse drag: there «Move to…» in the chat menu does the same.
import { useEffect, useState, type DragEvent, type MouseEvent } from 'react'
import { isWideScreen } from '../../app/useWideScreen'

/** The type of the data a dragged chat carries: only Fioca's own rows are accepted as a drop. */
export const CHAT_DRAG = 'application/x-fioca-chat'

/**
 * Whether a click on a chat asks for it to the side: ⌘-click on the Mac, Ctrl-click elsewhere, when there is room.
 *
 * @param event - the click
 * @returns true when it does
 */
export const asksBeside = (event: MouseEvent): boolean =>
  (/Mac/.test(navigator.platform) ? event.metaKey : event.ctrlKey) && isWideScreen()

/**
 * Makes an element a place where chats can be dropped.
 *
 * @param onChat - receives the id of the chat that was dropped
 * @returns whether a chat is over it right now, and the handlers to spread on the element
 * @example const { over, handlers } = useChatDrop((id) => move(id, projectId))
 */
export function useChatDrop(onChat: (id: string) => void) {
  const [over, setOver] = useState(false)
  const handlers = {
    onDragOver: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes(CHAT_DRAG)) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      setOver(true)
    },
    onDragLeave: (event: DragEvent) => {
      // Going over a child fires a leave on the parent: only a real exit counts.
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
    },
    onDrop: (event: DragEvent) => {
      const id = event.dataTransfer.getData(CHAT_DRAG)
      setOver(false)
      if (!id) return
      event.preventDefault()
      onChat(id)
    }
  }
  return { over, handlers }
}

/**
 * The chat being dragged from the list, from when it is taken to when it is let go.
 *
 * @returns its id, or null
 */
export function useDraggedChat(): string | null {
  const [id, setId] = useState<string | null>(null)
  useEffect(() => {
    // ! What a drag carries can be read only when it starts and when it ends, not on the way.
    const start = (event: globalThis.DragEvent) => setId(event.dataTransfer?.getData(CHAT_DRAG) || null)
    const end = () => setId(null)
    document.addEventListener('dragstart', start)
    document.addEventListener('dragend', end)
    document.addEventListener('drop', end)
    return () => {
      document.removeEventListener('dragstart', start)
      document.removeEventListener('dragend', end)
      document.removeEventListener('drop', end)
    }
  }, [])
  return id
}
