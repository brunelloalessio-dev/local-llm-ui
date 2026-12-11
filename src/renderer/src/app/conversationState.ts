import type { ChosenProcedure } from './useComposer'
import type { Conversation, Attachment, PersistedState } from '../../../shared/types'

/**
 * Text of an answer received but not yet drawn. `da` and `daThinking` are the positions
 * where `content` and `thinking` start in the full text, when the computer says so.
 */
export type Pending = {
  conversationId: string
  messageId: string
  content: string
  thinking: string
  da?: number
  daThinking?: number
}
/** A message as it was sent, kept so it can go back to the box or be sent again. */
export type SentMessage = {
  conversationId: string
  text: string
  images: string[]
  documenti: Attachment[]
  /** The procedure it followed, to choose it again if the message goes back to the box. */
  procedure?: ChosenProcedure
}

/**
 * Puts a new copy of a chat into the state, adding it if it was not there.
 *
 * @param current State of the screen, null while loading.
 * @param conversation The new copy.
 * @returns A new state with chats sorted from the most recent. The open chat does not change.
 */
export function replaceConversation(current: PersistedState | null, conversation: Conversation): PersistedState | null {
  if (!current) return current
  const exists = current.conversations.some((item) => item.id === conversation.id)
  const conversations = exists
    ? current.conversations.map((item) => (item.id === conversation.id ? conversation : item))
    : [conversation, ...current.conversations]
  return {
    ...current,
    conversations: conversations.sort((a, b) => b.updatedAt - a.updatedAt),
    activeId: current.activeId
  }
}

/**
 * Changes one message of one chat.
 *
 * @param current State of the screen, null while loading.
 * @param conversationId Chat that holds the message.
 * @param messageId Message to change.
 * @param update Receives the message and returns its new version.
 * @returns A new state, or null if there was none.
 */
export function patchMessage(
  current: PersistedState | null,
  conversationId: string,
  messageId: string,
  update: (message: Conversation['messages'][number]) => Conversation['messages'][number]
): PersistedState | null {
  if (!current) return current
  return {
    ...current,
    conversations: current.conversations.map((conversation) =>
      conversation.id === conversationId
        ? {
            ...conversation,
            messages: conversation.messages.map((message) => (message.id === messageId ? update(message) : message))
          }
        : conversation
    )
  }
}
