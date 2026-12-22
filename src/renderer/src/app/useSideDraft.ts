import { useEffect, useRef, useState } from 'react'

/** What was sent from the panel and may still be refused. */
type Sent = { chatId: string; messageId: string; text: string }

/**
 * The message box of the panel. The text belongs to its chat: another one in the panel starts with an empty
 * box. When the computer refuses a message (it is already answering someone else, or the phone cannot reach
 * it), the text comes back, unless something else has been written meanwhile.
 *
 * @param chatId - the chat in the panel, empty for none
 * @returns the text, its setter, and what to call when a message leaves
 */
export function useSideDraft(chatId: string) {
  const [typed, setTyped] = useState({ id: '', text: '' })
  const sent = useRef<Sent | null>(null)

  useEffect(
    () =>
      window.lume.onChatEvent((event) => {
        if (event.type !== 'error' || !sent.current || event.messageId !== sent.current.messageId) return
        const { chatId: id, text } = sent.current
        sent.current = null
        if (event.occupato || event.perso)
          setTyped((current) => (current.id === id && current.text.trim() ? current : { id, text }))
      }),
    []
  )

  return {
    draft: typed.id === chatId ? typed.text : '',
    setDraft: (text: string) => setTyped({ id: chatId, text }),
    /** Empties the box and remembers what left it. */
    leaves: (messageId: string, text: string) => {
      sent.current = { chatId, messageId, text }
      setTyped({ id: chatId, text: '' })
    }
  }
}
