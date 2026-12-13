import { useEffect, useState } from 'react'
import { useOpenChat } from './conversation'

/**
 * Drawing the lists of «What I decided so far» for the open chat: the button's call, the first drawing
 * when the panel opens on a chat without lists, and the short notice under the buttons.
 *
 * @param open whether the panel is open
 * @returns whether it is drawing, the notice for this chat (empty when there is none), a way to show
 * one, and the call that draws the lists again
 */
export function useDecisionsDraw(open: boolean) {
  const { conversation, busy } = useOpenChat()
  const [working, setWorking] = useState(false)
  // * A notice belongs to the chat it was about, so it does not follow the person to another chat.
  const [notice, setNoticeOf] = useState({ chatId: '', text: '' })
  const chatId = conversation?.id ?? ''
  const enough = (conversation?.messages.length ?? 0) >= 2

  /** Shows a notice for this chat. */
  function setNotice(text: string) {
    setNoticeOf({ chatId, text })
  }

  /** Asks the computer to draw the lists again. */
  async function update() {
    if (!chatId) return
    setWorking(true)
    setNotice('')
    const result = await window.lume.estraiDecisioni(chatId)
    setWorking(false)
    if (!result.ok) setNotice(result.errore ?? '')
  }

  // The first opening on a chat without lists draws them at once.
  useEffect(() => {
    if (!open || !chatId || conversation?.decisions || busy || !enough) return
    const timer = window.setTimeout(() => void update(), 0)
    return () => window.clearTimeout(timer)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- only when it opens or the chat changes
  }, [open, chatId])

  return { working, notice: notice.chatId === chatId ? notice.text : '', setNotice, update }
}
