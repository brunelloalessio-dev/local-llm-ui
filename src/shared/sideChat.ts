import type { Conversation, PersistedState } from './types'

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
