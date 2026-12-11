// A long answer written from the window is announced when the window is not in front.
import { LONG_REPLY_SECONDS } from '../shared/limits'
import type { ChatEvent } from '../shared/types'

/** When each answer started, by chat. Only answers sent from the window are here. */
const started = new Map<string, number>()

/**
 * Remembers that the window sent a message in this chat.
 *
 * @param chatId - the chat
 * @param now - the time, in milliseconds
 */
export function noteWindowReply(chatId: string, now: number): void {
  started.set(chatId, now)
}

/**
 * Says whether an event is the end of a long answer that the window asked for.
 * ! Answers started from the phone or by an automation are not here: the person is not at the Mac,
 * ! or the automation has its own notification.
 *
 * @param event - what happened
 * @param now - the time, in milliseconds
 * @returns the chat to open when the notification is clicked, or null
 */
export function longReplyChat(event: ChatEvent, now: number): string | null {
  if (event.type === 'error') {
    started.delete(event.conversationId)
    return null
  }
  if (event.type !== 'done') return null
  const since = started.get(event.conversation.id)
  started.delete(event.conversation.id)
  return since !== undefined && now - since >= LONG_REPLY_SECONDS * 1000 ? event.conversation.id : null
}
