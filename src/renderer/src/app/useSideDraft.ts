import { useEffect, useRef, useState } from 'react'
import type { Attachment } from '../../../shared/types'
import { useLatest } from './useLatest'

/** What is in the message box of the panel: the text, and what is attached. */
export type SideBox = { text: string; images: string[]; documents: Attachment[] }

/** What was sent from the panel and may still be refused. */
type Sent = { chatId: string; messageId: string; box: SideBox }

const EMPTY: SideBox = { text: '', images: [], documents: [] }

/** Whether nothing is in the box. */
const isEmpty = (box: SideBox): boolean => !box.text.trim() && !box.images.length && !box.documents.length

/**
 * The message box of the panel. What is in it belongs to its chat: another one in the panel starts with an empty
 * box. When the computer refuses a message (it is already answering someone else, or the phone cannot reach
 * it), text and attachments come back, unless something else has been written meanwhile.
 *
 * @param chatId - the chat in the panel, empty for none
 * @returns the box, what changes it, and what to call when a message leaves
 */
export function useSideDraft(chatId: string) {
  const [typed, setTyped] = useState<{ id: string; box: SideBox }>({ id: '', box: EMPTY })
  const sent = useRef<Sent | null>(null)
  const shown = useLatest(chatId)

  useEffect(
    () =>
      window.lume.onChatEvent((event) => {
        if (event.type !== 'error' || !sent.current || event.messageId !== sent.current.messageId) return
        const { chatId: id, box } = sent.current
        sent.current = null
        if (event.occupato || event.perso)
          setTyped((current) => (current.id === id && !isEmpty(current.box) ? current : { id, box }))
      }),
    []
  )

  return {
    box: typed.id === chatId ? typed.box : EMPTY,
    /** Changes a part of the box. */
    change: (part: Partial<SideBox>) => {
      // ! A file read slowly for one chat must not empty the box of the chat that took its place.
      if (shown.current !== chatId) return
      setTyped((current) => ({ id: chatId, box: { ...(current.id === chatId ? current.box : EMPTY), ...part } }))
    },
    /** Empties the box and remembers what left it. */
    leaves: (messageId: string, box: SideBox) => {
      sent.current = { chatId, messageId, box }
      setTyped({ id: chatId, box: EMPTY })
    }
  }
}
