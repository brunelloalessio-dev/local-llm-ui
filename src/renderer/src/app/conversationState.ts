import type { Conversation, Documento, PersistedState } from '../../../shared/types'

export type Pending = {
  conversationId: string
  messageId: string
  content: string
  thinking: string
  da?: number
  daThinking?: number
}
export type Attesa = { conversationId: string; text: string; image: string | null; documenti: Documento[] }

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
        ? { ...conversation, messages: conversation.messages.map((message) => (message.id === messageId ? update(message) : message)) }
        : conversation
    )
  }
}
