import { useReading } from './attachmentReading'
import { useMessageBox, useOpenChat } from '../chat/conversation'

/**
 * Whether the message being written is ready: something to send and a model. The server may be off: then
 * Enter keeps the message waiting (`useQueuedSend`).
 *
 * @returns true if it can be sent now or put in waiting
 */
export function useReadyToSend(): boolean {
  const reading = useReading()
  const content = useHasContent()
  return !reading && content
}

/**
 * Whether the box holds something to send and the chat has a model, a file still being read apart.
 *
 * @returns true if there is something to send
 */
export function useHasContent(): boolean {
  const { draft, images, documents } = useMessageBox()
  const { conversation } = useOpenChat()
  return Boolean(draft.trim() || images.length || documents.length) && Boolean(conversation?.model)
}

/**
 * Whether the message being written can leave now: it is ready and the server answers.
 *
 * @returns true if it can be sent
 */
export function useCanSend(): boolean {
  const { status } = useOpenChat()
  return useReadyToSend() && status?.online !== false
}
