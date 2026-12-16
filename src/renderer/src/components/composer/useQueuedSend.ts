import { useEffect, useRef, useState } from 'react'
import { queuedStep } from '../../../../shared/queuedSend'
import { useOpenChat } from '../chat/conversation'
import { useReadyToSend } from './useCanSend'

/**
 * Lets a message be written and sent while the model server is off: it waits, and leaves by itself when the
 * server answers. Waiting ends if the person changes chat or empties the box.
 *
 * @param submit sends the message now
 * @returns `waiting` (a message is waiting), `send` (sends now, or waits if the server is off) and `cancel`
 */
export function useQueuedSend(submit: () => void) {
  const { conversation, status } = useOpenChat()
  const ready = useReadyToSend()
  const [waitingChat, setWaitingChat] = useState<string | null>(null)
  const submitRef = useRef(submit)
  const online = status?.online !== false
  const step = queuedStep({ waitingChat, openChat: conversation?.id ?? '', online, hasContent: ready })

  // * Dropped while rendering, not in an effect: a stale wish must never fire with a message written later.
  if (step === 'drop') setWaitingChat(null)
  useEffect(() => {
    submitRef.current = submit
  })
  useEffect(() => {
    // Sending empties the box, so the next render drops the wish by itself.
    if (step === 'send') submitRef.current()
  }, [step])

  return {
    waiting: waitingChat !== null && step !== 'drop',
    send: () => (online ? submit() : ready && setWaitingChat(conversation?.id ?? '')),
    cancel: () => setWaitingChat(null)
  }
}
