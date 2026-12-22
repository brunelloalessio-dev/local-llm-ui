// The answer the small window shows, word by word, for the chat it asked in.
import { useEffect, useRef, useState } from 'react'

/** What the small window shows of the question being answered. */
export type Phase = 'idle' | 'waiting' | 'writing' | 'done' | 'error'

/**
 * Follows the answer of one chat.
 *
 * @returns the answer so far, its phase, an error text, the chat it follows, and what starts it, names its chat,
 *   fails it or empties it
 */
export function useQuickAnswer() {
  const [answer, setAnswer] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState('')
  const chatRef = useRef('')

  useEffect(
    () =>
      window.lume.onChatEvent((event) => {
        if (!chatRef.current) return
        if (event.type === 'token' && event.conversationId === chatRef.current) {
          setAnswer((current) => current + event.delta)
          setPhase('writing')
        } else if (event.type === 'done' && event.conversation.id === chatRef.current) setPhase('done')
        else if (event.type === 'error' && event.conversationId === chatRef.current) {
          setError(event.message)
          setPhase('error')
        }
      }),
    []
  )

  /** Starts from nothing, in a phase. */
  const start = (from: Phase) => {
    setAnswer('')
    setError('')
    setPhase(from)
  }
  return {
    answer,
    phase,
    error,
    chatRef,
    busy: phase === 'waiting' || phase === 'writing',
    start: () => start('waiting'),
    fail: () => setPhase('error'),
    empty: () => {
      chatRef.current = ''
      start('idle')
    }
  }
}
