import { decide, type RevisionDecision } from '../shared/revision'
import { getConversation, saveConversation } from './store'

/**
 * Records what the person decided about a change of a revised text, or about all of them.
 * It writes nothing outside the chat: the final text is copied or saved from the panel.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the revision
 * @param index - the change, or -1 for all of them
 * @param decision - what was decided
 * @returns false if the revision or the change is not there
 */
export function decideRevision(
  conversationId: string,
  messageId: string,
  index: number,
  decision: RevisionDecision
): boolean {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  const revision = message?.revision
  if (!conversation || !message || !revision) return false
  if (!Number.isInteger(index) || index < -1 || index >= revision.decisions.length) return false
  message.revision = decide(revision, index, decision)
  saveConversation(conversation)
  return true
}
