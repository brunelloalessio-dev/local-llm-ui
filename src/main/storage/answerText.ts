// The change of the text of an answer that keeps the old text as an earlier version.
import { REPLY_VERSIONS_MAX } from '../../shared/limits'
import { getConversation, saveConversation } from './conversations'
import { versionOf } from './replyVersion'

/**
 * Changes the text of an answer, keeping the text it had as the latest earlier version: «Annulla»
 * is then the same swap as choosing a version of a redone answer.
 *
 * @param conversationId - the chat
 * @param messageId - the answer
 * @param before - the text the change was made on; if the answer no longer has it, nothing changes
 * @param after - the new text
 * @returns where the old text went in `versioni`, or null if nothing changed
 */
export function changeAnswerText(
  conversationId: string,
  messageId: string,
  before: string,
  after: string
): number | null {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  if (!conversation || message?.role !== 'assistant' || message.content !== before || !after.trim()) return null
  // ! The model reads the transcript, not the screen: it must remember the new text too.
  const remembered = [...conversation.transcript]
    .reverse()
    .find((turn) => turn.role === 'assistant' && turn.content === before)
  // ! Without it (after a compaction) «Annulla» could not swap back: nothing changes, as in `keepVersion`.
  if (!remembered) return null
  remembered.content = after
  message.versioni = [...(message.versioni || []), versionOf(message)].slice(-REPLY_VERSIONS_MAX)
  message.content = after
  saveConversation(conversation)
  return message.versioni.length - 1
}
