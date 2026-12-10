// The answer to a plan written before starting: yes, or no. Nothing runs here.
import { replyInProgress } from './chat'
import { getConversation, saveConversation } from './store'

/**
 * Records the choice on the plan of the last answer. An older plan can no longer be started.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the plan
 * @param choice - start it, or drop it
 * @returns whether the choice was taken
 */
export function decidePlan(conversationId: string, messageId: string, choice: 'vai' | 'no'): boolean {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.at(-1)
  if (!conversation || replyInProgress() || message?.id !== messageId || message.plan?.state !== 'proposed')
    return false
  message.plan = { ...message.plan, state: choice === 'vai' ? 'accepted' : 'dropped' }
  saveConversation(conversation)
  return true
}
