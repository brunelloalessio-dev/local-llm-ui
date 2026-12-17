import { useEffect, useRef, useState } from 'react'
import { queuedStep } from '../../../../shared/queuedSend'
import { useOpenChat } from '../chat/conversation'
import { useHasContent } from './useCanSend'

/**
 * Lets a message be written and sent while the model server is off or an answer is being written: it waits,
 * and leaves by itself when the server answers or the answer ends. Waiting ends if the person changes chat
 * or empties the box.
 *
 * @param submit sends the message now
 * @returns `waiting` (a message is waiting), `behind` (what it waits for), `send` (sends now, or waits)
 *   and `cancel`
 */
export function useQueuedSend(submit: () => void) {
  const { conversation, status, busy } = useOpenChat()
  const hasContent = useHasContent()
  const [waitingChat, setWaitingChat] = useState<string | null>(null)
  const submitRef = useRef(submit)
  const online = status?.online !== false
  // A message sent during an answer waits for it: the chat only grows, nothing is read again.
  const ready = online && !busy
  const step = queuedStep({ waitingChat, openChat: conversation?.id ?? '', online: ready, hasContent })

  // * Dropped while rendering, not in an effect: a stale wish must never fire with a message written later.
  if (step === 'drop') setWaitingChat(null)
  useEffect(() => {
    submitRef.current = submit
  })
  useEffect(() => {
    // Sending empties the box, so the next render drops the wish by itself.
    // Cleared here too: a refused send leaves the box full, and the wish must not wait for the next outage.
    if (step === 'send') {
      submitRef.current()
      queueMicrotask(() => setWaitingChat(null))
    }
  }, [step])

  return {
    waiting: waitingChat !== null && step !== 'drop',
    behind: online ? ('answer' as const) : ('server' as const),
    send: () => (ready ? submit() : hasContent && setWaitingChat(conversation?.id ?? '')),
    cancel: () => setWaitingChat(null)
  }
}
