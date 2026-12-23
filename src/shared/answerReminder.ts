/**
 * «Ricordamelo» under an answer (23/12/2026): what to be reminded of, and for which day. The program looks for the day
 * in the answer, without a model, and the person sees both before anything is written. Logic only.
 */
import { withoutDrawn } from './drawnBlocks'
import { EVENT_TITLE_MAX, REMINDER_BEFORE_MAX } from './limits'
import { datesWritten, MONTH_INDEX } from './monthClose'
import { isObject, oneLine, realDay } from './validate'

/** What the reminder says, and the day it is about; the day is empty when the answer names none. */
export type AnswerReminder = { title: string; day: string }

/** What the click on «Add» sends: `before` is how many days before the day. */
export type ReminderAsked = AnswerReminder & { before: number }

const MONTHS = Object.keys(MONTH_INDEX).join('|')
/** «31 gennaio» and «January 31», with or without a year: «31 gennaio del 2028» has one. */
const DAY_FIRST = new RegExp(
  `(?<![\\d/.])(\\d{1,2})(?:\\s?[°º]|st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTHS})(?!\\p{L})(?:,?\\s+(?:del\\s+|of\\s+)?(\\d{4})(?!\\d))?`,
  'giu'
)
const MONTH_FIRST = new RegExp(
  `(?<!\\p{L})(${MONTHS})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?!\\d)(?:,?\\s+(\\d{4})(?!\\d))?`,
  'giu'
)

const pad = (value: number): string => String(value).padStart(2, '0')
const keyOf = (year: number, month: number, day: number): string => realDay(`${year}-${pad(month + 1)}-${pad(day)}`)

/** Every day named in a text, in order. One without its year is the next to come. */
function daysIn(text: string, today: string): { day: string; at: number }[] {
  const year = Number(today.slice(0, 4))
  /** The first time it comes from today on. 29 February may take some years. */
  const coming = (month: number, day: number): string =>
    [0, 1, 2, 3, 4].map((more) => keyOf(year + more, month, day)).find((key) => key && key >= today) ?? ''
  const monthOf = (name: string) => MONTH_INDEX[name.toLowerCase()]
  const whole = datesWritten(text).map((date) => ({ day: keyOf(date.year, date.month, date.day), at: date.at }))
  const first = [...text.matchAll(MONTH_FIRST)].map((match) => ({
    day: match[3]
      ? keyOf(Number(match[3]), monthOf(match[1]), Number(match[2]))
      : coming(monthOf(match[1]), Number(match[2])),
    at: match.index,
    end: match.index + match[0].length
  }))
  // «31 gennaio 5» would be read from both sides: the day before the month wins.
  const bare = [...text.matchAll(DAY_FIRST)].map((match) => ({
    day: match[3]
      ? keyOf(Number(match[3]), monthOf(match[2]), Number(match[1]))
      : coming(monthOf(match[2]), Number(match[1])),
    at: match.index
  }))
  const taken = [...whole, ...bare]
  return [...taken, ...first.filter(({ at, end }) => !taken.some((one) => one.at < end && one.at + 24 > at))]
    .filter(({ day }) => day)
    .sort((a, b) => a.at - b.at)
}

/** A line without the marks of Markdown and the numbers of the citations. */
const plain = (line: string): string =>
  line
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[\d+\]/g, '')
    .replace(/^\s*(?:#+|[-*•]|\d+[.)]|>)\s+/, '')
    .replace(/[*_`|]+/g, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')

/** The sentence around a place of a line. */
function sentenceAt(line: string, at: number): string {
  const ends = [...line.matchAll(/[.!?](?=\s+\p{Lu})/gu)].map((match) => match.index + 1)
  const from = ends.filter((end) => end <= at).at(-1) ?? 0
  const to = ends.find((end) => end > at) ?? line.length
  return line.slice(from, to)
}

/**
 * What an answer can be a reminder of.
 *
 * @param content - the answer
 * @param chat - the title of its chat, for an answer that names no day
 * @param now - today
 * @returns the sentence with the first day to come and that day; or the title of the chat, and no day
 * @example reminderIn('Il bollo si paga entro il 31 gennaio.', 'Auto', new Date(2026, 11, 23)).day // '2027-01-31'
 */
export function reminderIn(content: string, chat: string, now: Date): AnswerReminder {
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const text = withoutDrawn(content).replace(/```[\s\S]*?(?:```|$)/g, '')
  for (const raw of text.split('\n')) {
    const line = plain(raw)
    const found = daysIn(line, today).find(({ day }) => day >= today)
    if (!found) continue
    const title = oneLine(sentenceAt(line, found.at).replace(/[.:;,\s]+$/, ''), EVENT_TITLE_MAX)
    if (title) return { title, day: found.day }
  }
  return { title: oneLine(chat, EVENT_TITLE_MAX), day: '' }
}

/**
 * Checks what the page sends with the click.
 *
 * @param value - not trusted
 * @returns the reminder, or null when something is missing or wrong
 */
export function receivedReminder(value: unknown): ReminderAsked | null {
  if (!isObject(value)) return null
  const [title, day, before] = [oneLine(value.title, EVENT_TITLE_MAX), realDay(value.day), value.before]
  if (!title || !day || !Number.isInteger(before) || (before as number) < 0 || (before as number) > REMINDER_BEFORE_MAX)
    return null
  return { title, day, before: before as number }
}
