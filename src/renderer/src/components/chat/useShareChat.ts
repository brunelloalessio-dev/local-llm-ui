import { useEffect, useState } from 'react'
import { useOpenChat } from './conversation'
import { chatText } from './messages'
import { shareText } from './share'
import { useLanguage } from '../../language'
import { useOnChange } from '../common/useOnChange'

/**
 * Sharing the whole chat.
 *
 * @returns how to share it, and the note to show for a moment when it was copied instead
 */
export function useShareChat() {
  const { conversation, busy } = useOpenChat()
  const [shareNote, setShareNote] = useState('')
  const labels = useLanguage().testi.chat
  const chatId = conversation?.id || ''

  useOnChange(chatId, () => setShareNote(''))

  useEffect(() => {
    if (!shareNote) return
    const timer = window.setTimeout(() => setShareNote(''), 1500)
    return () => window.clearTimeout(timer)
  }, [shareNote])

  /** Shares the whole chat as text, or copies it where sharing is not available. */
  function shareChat() {
    if (!conversation || conversation.messages.length === 0 || busy) return
    void shareText(chatText(conversation, labels)).then((result) => {
      if (result === 'copiato') setShareNote('Copiato')
    })
  }

  return { shareChat, shareNote }
}
