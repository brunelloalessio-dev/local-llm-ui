import { useMessageBox, useOpenChat } from '../chat/conversation'

/**
 * Whether the message being written can leave: something to send, a model and a server that answers.
 *
 * @returns true if it can be sent
 */
export function useCanSend(): boolean {
  const { draft, image, documents } = useMessageBox()
  const { conversation, status } = useOpenChat()
  const hasContent = Boolean(draft.trim() || image || documents.length)
  return status?.online !== false && hasContent && Boolean(conversation?.model)
}
