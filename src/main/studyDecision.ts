/**
 * Remembers which study cards of an answer were missed. It writes nothing outside the chat:
 * the indexes stay on the message, so the copies keep them.
 */
import { studyMissedFrom } from '../shared/studyCards'
import { nextSchedule } from '../shared/studyReview'
import { getConversation, saveConversation } from './store'

/**
 * Stores the missed cards of one answer.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the cards
 * @param missed - their indexes, as `1,4`, or empty when none were missed
 * @param wrong - the card answered wrong just now, as a number or text; empty when it was a right answer
 * @returns false when the answer has no cards
 */
export function markStudy(conversationId: string, messageId: string, missed: unknown, wrong?: unknown): boolean {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  const cards = message?.studyCards
  if (!conversation || !message || !cards?.length) return false
  const indexes = studyMissedFrom(missed, cards.length)
  const wrongIndex =
    typeof wrong === 'string' && wrong.trim() !== '' ? Number(wrong) : typeof wrong === 'number' ? wrong : undefined
  const schedule = nextSchedule(
    message.studyDue ?? [],
    message.studyMissed ?? [],
    indexes ?? [],
    Date.now(),
    wrongIndex
  )
  if (schedule.length) message.studyDue = schedule
  else delete message.studyDue
  if (indexes) message.studyMissed = indexes
  else delete message.studyMissed
  saveConversation(conversation)
  return true
}
