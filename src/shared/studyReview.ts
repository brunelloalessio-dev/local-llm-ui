// The memory of the study cards: when each one comes back. The days are worked out by `ts-fsrs`, on the computer
// (`main/studyScheduler.ts`); here is what is saved on the message, which cards are due, and how the old schedule
// (1, 3 and 7 days for the missed ones) becomes the new one. Logic only.
import { localDay } from './dayKey'
import { STUDY_NEW_A_DAY, STUDY_REVIEW_DAYS } from './limits'
import type { StudyCard } from './studyCards'

import type { Conversation, UiMessage } from './types'
import { isObject } from './validate'

/** One card on the schedule before 3.7.0. `step` is the index into `STUDY_REVIEW_DAYS`, `at` when it is due (ms). */
export type StudyDue = { i: number; step: number; at: number }

/**
 * What is remembered of one card. ! Saved on the message: the names do not change. `due` and `last` are moments in ms;
 * `stability` is in days, `difficulty` from 1 to 10.
 */
export type StudyMemory = {
  i: number
  stability: number
  difficulty: number
  due: number
  last: number
  reps: number
  lapses: number
}

/** The part of a message that is about its cards. */
type Deck = Pick<UiMessage, 'studyCards' | 'studyMissed' | 'studyDue' | 'studyPlan'>

const DAY_MS = 24 * 60 * 60 * 1000
/** The middle of the scale, for a card that was on the old schedule. */
const DIFFICULTY = 5

/**
 * What is remembered of a card, the old schedule included: a card of that one keeps its day, and one marked «review
 * again» before there was a schedule is due now.
 *
 * @param deck - the message with the cards
 * @param index - which card
 * @param now - the current moment, in milliseconds
 * @returns its memory, or null for a card never answered, or known at once
 */
export function memoryOf(deck: Deck, index: number, now: number): StudyMemory | null {
  const known = deck.studyPlan?.find(({ i }) => i === index)
  if (known) return known
  const old = deck.studyDue?.find(({ i }) => i === index)
  const base = { i: index, difficulty: DIFFICULTY, reps: 1, lapses: 1 }
  if (old) {
    const days = STUDY_REVIEW_DAYS[old.step]
    return { ...base, stability: days, due: old.at, last: old.at - days * DAY_MS }
  }
  return deck.studyMissed?.includes(index) ? { ...base, stability: 1, due: now, last: now - DAY_MS } : null
}

/** Whether a card comes back today or was to come back before: by the day, not by the hour. */
const isDue = (memory: StudyMemory | null, now: number): boolean =>
  memory !== null && localDay(new Date(memory.due)) <= localDay(new Date(now))

/**
 * The cards of a message due today.
 *
 * @param deck - the message with the cards
 * @param now - the current moment, in milliseconds
 * @returns their indexes
 */
export const dueCards = (deck: Deck | undefined, now: number): number[] =>
  (deck?.studyCards ?? []).flatMap((_, index) => (isDue(memoryOf(deck!, index, now), now) ? [index] : []))

/**
 * How many days are left to the exam of a chat.
 *
 * @param chat - the chat
 * @param now - the current moment, in milliseconds
 * @returns whole days, 0 on the day itself; null without an exam, or once it has passed
 */
export function daysToExam(chat: Pick<Conversation, 'examDay'>, now: number): number | null {
  if (!chat.examDay) return null
  const left = Math.round((Date.parse(chat.examDay) - Date.parse(localDay(new Date(now)))) / DAY_MS)
  return left >= 0 ? left : null
}

/** One card of today, with where it is. */
export type TodayCard = StudyCard & { conversationId: string; messageId: string; index: number; title: string }

/**
 * The cards to study today, from all the chats in one deck: those that come back, the oldest first, then some never
 * seen, a few a day. The same card in two chats (a copy of a chat) counts once.
 * A chat with an exam to come shares its unseen cards over the days before the eve, and on the eve brings back all.
 *
 * @param conversations - all the chats
 * @param now - the current moment, in milliseconds
 * @returns the cards
 */
export function todayCards(conversations: Conversation[], now: number): TodayCard[] {
  const exams = new Map(conversations.map((chat) => [chat.id, daysToExam(chat, now)]))
  const all = conversations.flatMap((chat) =>
    chat.temporary
      ? []
      : chat.messages.flatMap((message) =>
          (message.studyCards ?? []).map((card, index) => ({
            card: { ...card, conversationId: chat.id, messageId: message.id, index, title: chat.title },
            memory: memoryOf(message, index, now)
          }))
        )
  )
  // The one already studied comes before its copy.
  const seen = new Set<string>()
  const each = all
    // Then the one with an exam: its date must not be lost to a chat without.
    .sort(
      (a, b) =>
        Number(b.memory !== null) - Number(a.memory !== null) ||
        Number(exams.get(b.card.conversationId) !== null) - Number(exams.get(a.card.conversationId) !== null)
    )
    .filter(({ card }) => {
      const key = `${card.question}\n${card.answer}`
      return !seen.has(key) && seen.add(key)
    })
  const today = localDay(new Date(now))
  const exam = ({ card }: (typeof each)[number]) => exams.get(card.conversationId) ?? null
  const startedToday = ({ memory }: (typeof each)[number]) =>
    memory?.reps === 1 && localDay(new Date(memory.last)) === today
  const due = each
    .filter(
      (one) =>
        isDue(one.memory, now) ||
        // The eve: all that was not already seen today.
        (exam(one) === 1 && one.memory !== null && localDay(new Date(one.memory.last)) !== today)
    )
    .sort((a, b) => (a.memory?.due ?? 0) - (b.memory?.due ?? 0))
  const usual = each.filter((one) => exam(one) === null)
  const fresh = usual
    .filter(({ memory }) => !memory)
    .slice(0, Math.max(0, STUDY_NEW_A_DAY - usual.filter(startedToday).length))
  for (const [chat, days] of exams) {
    if (days === null) continue
    const cards = each.filter(({ card }) => card.conversationId === chat)
    const unseen = cards.filter(({ memory }) => !memory)
    const started = cards.filter(startedToday).length
    // The days before the eve, today included: the eve is for going over everything.
    const share = Math.ceil((unseen.length + started) / Math.max(1, days - 1)) - started
    fresh.push(...unseen.slice(0, Math.max(0, share)))
  }
  return [...due, ...fresh].map(({ card }) => card)
}

/**
 * Whether there are cards to study in any chat, today or another day.
 *
 * @param conversations - all the chats
 * @returns true with one card
 */
export const hasStudyCards = (conversations: Conversation[]): boolean =>
  conversations.some((chat) => !chat.temporary && chat.messages.some((message) => message.studyCards?.length))

/**
 * Reads a schedule saved on a message. A card that is not in the deck, a step out of range or a
 * bad time is left out.
 *
 * @param value What was stored, not trusted.
 * @param count How many cards the message has.
 * @returns the schedule, or nothing when it is empty
 */
export function studyDueFrom(value: unknown, count: number): StudyDue[] | undefined {
  if (!Array.isArray(value)) return undefined
  const seen = new Set<number>()
  const list: StudyDue[] = []
  for (const item of value.filter(isObject)) {
    const { i, step, at } = item
    if (!Number.isInteger(i) || !Number.isInteger(step) || !Number.isFinite(at)) continue
    const index = i as number
    const stage = step as number
    if (index < 0 || index >= count || stage < 0 || stage >= STUDY_REVIEW_DAYS.length || seen.has(index)) continue
    seen.add(index)
    list.push({ i: index, step: stage, at: at as number })
  }
  return list.length ? list : undefined
}

/**
 * Reads the memory saved on a message. A card that is not in the deck, or a number out of place, is left out.
 *
 * @param value - what was stored, not trusted
 * @param count - how many cards the message has
 * @returns the memory, or nothing when it is empty
 */
export function studyPlanFrom(value: unknown, count: number): StudyMemory[] | undefined {
  if (!Array.isArray(value)) return undefined
  const list = new Map<number, StudyMemory>()
  for (const item of value.filter(isObject)) {
    const { i, stability, difficulty, due, last, reps, lapses } = item as Record<string, number>
    if (![i, stability, difficulty, due, last, reps, lapses].every(Number.isFinite)) continue
    if (!Number.isInteger(i) || i < 0 || i >= count || list.has(i)) continue
    if (stability <= 0 || difficulty < 1 || difficulty > 10 || reps < 0 || lapses < 0) continue
    list.set(i, { i, stability, difficulty, due, last, reps: Math.round(reps), lapses: Math.round(lapses) })
  }
  return list.size ? [...list.values()] : undefined
}
