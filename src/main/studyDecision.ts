/**
 * Remembers how the study cards were answered. It writes nothing outside the chat: what is remembered stays on the
 * message, so the copies keep it.
 */
import { localDay } from '../shared/dayKey'
import { studyMissedFrom } from '../shared/studyCards'
import { realDay } from '../shared/validate'
import { memoryOf, todayCards, type TodayCard } from '../shared/studyReview'
import { getConversation, saveConversation, sortedConversations } from './store'
import { daysIfKnown, reviewed } from './studyScheduler'

/** The answer with its cards, or null. */
function deckOf(conversationId: string, messageId: string) {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  return conversation && message?.studyCards?.length
    ? { conversation, message, count: message.studyCards.length }
    : null
}

/**
 * Remembers one answer: when the card comes back, and whether it is among the missed ones.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the cards
 * @param index - which card, not trusted
 * @param knew - whether the person knew it
 * @param now - the current moment, in milliseconds
 * @returns false when there is no such card
 */
export async function answerCard(
  conversationId: string,
  messageId: string,
  index: unknown,
  knew: boolean,
  now = Date.now()
): Promise<boolean> {
  const before = deckOf(conversationId, messageId)
  if (!before || !Number.isInteger(index) || (index as number) < 0 || (index as number) >= before.count) return false
  const at = index as number
  const known = before.message.studyPlan?.find(({ i }) => i === at)
  // Going over the missed ones, or starting again, on the same day: knowing it now says nothing about tomorrow.
  const again = knew && known && localDay(new Date(known.last)) === localDay(new Date(now))
  const memory = again ? known : await reviewed(at, memoryOf(before.message, at, now), knew, now)
  // ! Read again after the wait: another device may have answered another card meanwhile.
  const deck = deckOf(conversationId, messageId)
  if (!deck) return false
  const { conversation, message } = deck
  message.studyPlan = [...(message.studyPlan ?? []).filter(({ i }) => i !== at), memory].sort((a, b) => a.i - b.i)
  // From here on this card is on the new schedule only.
  const old = (message.studyDue ?? []).filter(({ i }) => i !== at)
  if (old.length) message.studyDue = old
  else delete message.studyDue
  const missed = (message.studyMissed ?? []).filter((one) => one !== at)
  if (!knew) missed.push(at)
  if (missed.length) message.studyMissed = missed.sort((a, b) => a - b)
  else delete message.studyMissed
  saveConversation(conversation)
  return true
}

/**
 * The same from a page older than 3.7.0, which sends the whole list of the missed cards: what changed in it is an
 * answer.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the cards
 * @param missed - the indexes of the missed cards, as `1,4`, or empty when none were missed
 * @param wrong - the card answered wrong just now, as a number or text; empty when it was a right answer
 * @returns false when the answer has no cards
 */
export async function markStudy(
  conversationId: string,
  messageId: string,
  missed: unknown,
  wrong?: unknown
): Promise<boolean> {
  const deck = deckOf(conversationId, messageId)
  if (!deck) return false
  const before = deck.message.studyMissed ?? []
  const after = studyMissedFrom(missed, deck.count) ?? []
  const again = studyMissedFrom(String(wrong ?? ''), deck.count) ?? []
  const lost = new Set([...after.filter((index) => !before.includes(index)), ...again])
  for (const index of lost) await answerCard(conversationId, messageId, index, false)
  for (const index of before) if (!after.includes(index)) await answerCard(conversationId, messageId, index, true)
  return true
}

/**
 * Sets, or takes away, the day of the exam of a chat with cards.
 *
 * @param conversationId - the chat
 * @param day - `aaaa-mm-gg`, not trusted; anything else takes it away
 * @returns false when there is no such chat with cards
 */
export function setExamDay(conversationId: string, day: unknown): boolean {
  const chat = getConversation(conversationId)
  if (!chat?.messages.some((message) => message.studyCards?.length)) return false
  chat.examDay = realDay(day) || undefined
  saveConversation(chat)
  return true
}

/** A card of today, with the days it would stay away if the person knew it. */
export type DayCard = TodayCard & { days: number }

/**
 * The deck of today, from all the chats.
 *
 * @param now - the current moment, in milliseconds
 * @returns the cards, each with when it would come back
 */
export function dayDeck(now = Date.now()): Promise<DayCard[]> {
  const chats = sortedConversations()
  return Promise.all(
    todayCards(chats, now).map(async (card) => {
      const message = chats
        .find(({ id }) => id === card.conversationId)
        ?.messages.find(({ id }) => id === card.messageId)
      return { ...card, days: await daysIfKnown(message ? memoryOf(message, card.index, now) : null, now) }
    })
  )
}
