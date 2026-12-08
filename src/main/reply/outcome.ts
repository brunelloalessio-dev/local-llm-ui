import type { Conversation } from '../../shared/types'
import { saveConversation } from '../store'
import type { Emit } from './running'
import { assistantMessage } from './request'

export function finishError(emit: Emit, conversation: Conversation, messageId: string, message: string): void {
  const visible = assistantMessage(conversation, messageId)
  visible.error = message
  saveConversation(conversation)
  emit({
    type: 'error',
    conversationId: conversation.id,
    messageId,
    message,
    conversation
  })
}

export function aborted(emit: Emit, conversation: Conversation): void {
  try {
    saveConversation(conversation)
  } catch (error) {
    console.error('Chat interrotta non salvata:', error instanceof Error ? error.message : error)
  }
  // Una foto del momento: chi la legge dopo non deve vederci il messaggio successivo.
  emit({ type: 'aborted', conversation: structuredClone(conversation) })
}
