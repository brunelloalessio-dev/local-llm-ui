import { useReading } from './attachmentReading'
import { useMessageBox, useOpenChat } from '../chat/conversation'

/**
 * Whether the message being written can leave: something to send, a model and a server that answers.
 *
 * @returns true if it can be sent
 */
export function useCanSend(): boolean {
  const { draft, images, documents } = useMessageBox()
  const { conversation, status } = useOpenChat()
  const reading = useReading()
  const hasContent = Boolean(draft.trim() || images.length || documents.length)
  return !reading && status?.online !== false && hasContent && Boolean(conversation?.model)
}
