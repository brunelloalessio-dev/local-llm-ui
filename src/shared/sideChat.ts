import { CHAT_TITLE_MAX } from './limits'
import type { Conversation, PersistedState } from './types'
import { oneLine } from './validate'

/**
 * The temporary chat shown in the panel beside the open one: the one started with «Ask on the side»
 * from the open chat, if there is one.
 *
 * @param state - the chats on screen, null while loading
 * @param openId - the open chat
 * @returns the side chat, or null
 */
export function sideChatOf(state: PersistedState | null, openId: string | null | undefined): Conversation | null {
  if (!state || !openId) return null
  return state.conversations.find((chat) => chat.temporary && chat.continuedFrom?.id === openId) ?? null
}

/**
 * The title a side chat takes when it is kept: its first question, on one line.
 *
 * @param chat - the side chat
 * @returns the first question cut to a title, or the title it had when nothing was asked yet
 * @example keptTitle(side) // 'Che vuol dire lente?'
 */
export function keptTitle(chat: Conversation): string {
  const first = chat.messages.find((message) => message.role === 'user')
  return oneLine(first?.content, CHAT_TITLE_MAX) || chat.title
}
