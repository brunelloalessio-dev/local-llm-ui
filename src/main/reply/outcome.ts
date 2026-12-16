import type { Conversation, UiMessage } from '../../shared/types'
import { saveConversation } from '../store'
import type { Emit } from './running'
import { assistantMessage } from './request'
import { clearUnfinished } from './unfinished'

/**
 * Ends a reply with an error: stores it on the assistant message and tells the clients.
 *
 * @param emit - sends the event to the clients
 * @param conversation - the chat being answered; it gets saved
 * @param messageId - the assistant message that failed
 * @param message - the text the user reads
 */
export function finishError(emit: Emit, conversation: Conversation, messageId: string, message: string): void {
  const visible = assistantMessage(conversation, messageId)
  visible.error = message
  // Half an answer survives an error (crash, timeout, memory): it can be carried on.
  if (visible.content.trim()) visible.paused = 'error'
  saveConversation(conversation)
  clearUnfinished(messageId)
  emit({
    type: 'error',
    conversationId: conversation.id,
    messageId,
    message,
    conversation
  })
}

/**
 * Ends a reply stopped by the user: saves what is there and tells the clients.
 * A failed save is only logged, because the event must still go out.
 *
 * @param emit - sends the event to the clients
 * @param conversation - the chat being answered
 */
export function aborted(emit: Emit, conversation: Conversation): void {
  try {
    saveConversation(conversation)
    // The stopped answer is the last message of the chat.
    clearUnfinished(conversation.messages.at(-1)?.id ?? '')
  } catch (error) {
    console.error('Chat interrotta non salvata:', error instanceof Error ? error.message : error)
  }
  // A snapshot of this moment: whoever reads it later must not see the next message in it.
  emit({ type: 'aborted', conversation: structuredClone(conversation) })
}

/**
 * Notes that Stop cut an answer that had already done something, so it can be carried on. An answer
 * still empty is simply redone.
 *
 * @param draft - the answer
 */
export function markStopped(draft: UiMessage): void {
  if (draft.content.trim() || draft.traces?.length || draft.plan?.done) draft.paused = 'stopped'
}
