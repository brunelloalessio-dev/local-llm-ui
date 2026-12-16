/**
 * The lines of «Today» under a new chat: today's appointments and reminders, and the answers the
 * automations wrote today. Built without a model.
 */
import type { Conversation } from './types'
import type { WeekItem } from './week'

/** An answer an automation wrote today: the chat it opens. */
export type TodayResult = { id: string; title: string }

/** One line: an appointment or reminder with its clock, or an automation's answer to open. */
export type TodayLine =
  { kind: 'event' | 'reminder'; time: string; title: string } | { kind: 'result'; id: string; title: string }

/** A day as `yyyy-MM-dd`, in the clock of this computer. */
const dayKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/**
 * The automation chats written today that ended well, newest first.
 *
 * @param conversations - all the chats
 * @param now - the current moment
 * @param writing - the chat being answered now, which has no result yet
 * @returns their ids and titles
 */
export function todayResults(conversations: Conversation[], now: Date, writing = ''): TodayResult[] {
  const today = dayKey(now)
  return conversations
    .filter((chat) => {
      if (!chat.automationId || chat.id === writing || dayKey(new Date(chat.createdAt)) !== today) return false
      const last = chat.messages.at(-1)
      return last?.role === 'assistant' && !last.error && Boolean(last.content)
    })
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((chat) => ({ id: chat.id, title: chat.title }))
}

/**
 * Today's lines: all-day and timed appointments, then reminders, then the automations.
 *
 * @param items - the week read from the Mac, empty elsewhere
 * @param results - today's automation answers
 * @param now - the current moment
 * @returns the lines
 */
export function todayLines(items: WeekItem[], results: TodayResult[], now: Date): TodayLine[] {
  const today = dayKey(now)
  const mine = items.filter((item) => item.day === today)
  const lines = (kind: WeekItem['kind']): TodayLine[] =>
    mine.filter((item) => item.kind === kind).map(({ time, title }) => ({ kind, time, title }))
  return [
    ...lines('event'),
    ...lines('reminder'),
    ...results.map((result): TodayLine => ({ kind: 'result', ...result }))
  ]
}
