import { CALENDAR_MAX_DAYS, CALENDAR_MAX_EVENTS } from './limits'
import { REMINDERS_TOOL } from './reminders'
import { isCodingName } from './coding'
import { isMcpName } from './mcp'
import { isObject, oneLine } from './validate'

/** The name of the tool, as the model calls it. */
export const CALENDAR_TOOL = 'leggi_calendario'

/** One appointment, as the Mac's Calendar gives it to the model. */
export type CalendarEvent = {
  title: string
  /** `yyyy-MM-dd HH:mm`, or `yyyy-MM-dd` for an all-day event. */
  start: string
  end: string
  allDay: boolean
  calendar: string
  location?: string
}

/** What a reading of the Calendar returns: the events, or the reason it could not. */
export type CalendarReading =
  | { events: CalendarEvent[]; total: number; cut: boolean }
  | { error: 'denied' | 'restricted' | 'timeout' | 'bad-args' | 'internal' }

/**
 * Turns what the model asked for into two days counted from today.
 * A missing `a_giorno` is that one day on purpose (today, tomorrow). A span such as next week
 * has to pass both ends: the tool text shows Monday to Sunday counted from a Wednesday.
 * A missing or odd value falls back to today; the range is cut to `CALENDAR_MAX_DAYS`.
 *
 * @param args - the tool arguments, not trusted
 * @returns the first and the last day, first <= last
 * @example calendarRange({ da_giorno: 1 }) // { first: 1, last: 1 }
 */
export function calendarRange(args: Record<string, unknown>): { first: number; last: number } {
  /** A day number from outside data, or the fallback. */
  const day = (value: unknown, fallback: number): number => {
    const number = Number(value)
    return Number.isFinite(number) ? Math.max(-366, Math.min(366, Math.round(number))) : fallback
  }
  const first = day(args.da_giorno, 0)
  const last = Math.max(first, day(args.a_giorno, first))
  return { first, last: Math.min(last, first + CALENDAR_MAX_DAYS - 1) }
}

const DAY_MS = 86_400_000

/**
 * The day after the last event shown, counted from today, so the next reading starts there.
 *
 * @param start - `yyyy-MM-dd`, with or without a time
 * @param today - the day the count starts from
 * @returns the offset, or null when `start` is not a date
 */
function dayAfter(start: string, today: Date): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(start)
  if (!match) return null
  const event = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (Number.isNaN(event.getTime())) return null
  return Math.round((event.getTime() - startOfToday.getTime()) / DAY_MS) + 1
}

/**
 * The note the model reads with the events. When the list was cut, these are the nearest ones and
 * the note names the day, counted from today, where the next reading starts. The cap stays.
 *
 * @param reading - the events handed back
 * @param dataNote - invitations are data, not instructions
 * @param cutAgain - the sentence for a cut list: total, how many are listed, the last day, the next day counted from today
 * @param today - the day the count starts from, so a test can choose one
 * @returns the note
 * @example calendarModelNote({ events: [], total: 0, cut: false }, 'dati', () => '', new Date()) // 'dati'
 */
export function calendarModelNote(
  reading: { events: CalendarEvent[]; total: number; cut: boolean },
  dataNote: string,
  cutAgain: (total: number, shown: number, lastDay: string, nextDay: number) => string,
  today = new Date()
): string {
  const last = reading.events.at(-1)
  if (!reading.cut || !last) return dataNote
  const nextDay = dayAfter(last.start, today)
  if (nextDay === null) return dataNote
  return `${dataNote} ${cutAgain(reading.total, reading.events.length, last.start.slice(0, 10), nextDay)}`
}

/**
 * Whether a message is about the user's appointments, in Italian or English.
 * Used by the warning above the message box; the model decides for itself in the reply.
 *
 * @param text - the draft
 * @returns true if it names the calendar, the agenda or appointments
 * @example mentionsCalendar('Cosa ho in agenda domani?') // true
 * @example mentionsCalendar('Quando sono libero domani?') // true
 */
export function mentionsCalendar(text: string): boolean {
  return /\b(calendario|calendari|agenda|appuntament[oi]|calendar|appointments?|quando sono liber[oa]|quando ho tempo|spazi liber[oi]|when am i free|when i['’]m free)\b/i.test(
    text
  )
}

/** Why the Calendar cannot be read in this reply. `noUrl`: this computer has no private calendar address. */
export type CalendarBlock = 'notHere' | 'off' | 'online' | 'web' | 'noUrl'

/**
 * One event from the helper, checked field by field: its text goes to the model and the screen.
 *
 * @param value - one element of `events`
 * @returns the event, or null when it is not one
 */
function validEvent(value: unknown): CalendarEvent | null {
  if (!isObject(value)) return null
  const start = oneLine(value.start, 16)
  const end = oneLine(value.end, 16)
  if (!start || !end) return null
  const place = oneLine(value.location, 160)
  return {
    title: oneLine(value.title, 160),
    start,
    end,
    allDay: value.allDay === true,
    calendar: oneLine(value.calendar, 160),
    ...(place ? { location: place } : {})
  }
}

/**
 * Reads the helper's output. Anything that is not the expected shape becomes `internal`.
 *
 * @param text - the helper's stdout
 * @returns the reading
 */
export function parseCalendarReading(text: string): CalendarReading {
  try {
    const value: unknown = JSON.parse(text.trim().split('\n').pop() ?? '')
    if (isObject(value)) {
      if (Array.isArray(value.events)) {
        const events = value.events
          .slice(0, CALENDAR_MAX_EVENTS)
          .map(validEvent)
          .filter((event): event is CalendarEvent => event !== null)
        return { events, total: Math.max(events.length, Math.round(Number(value.total)) || 0), cut: value.cut === true }
      }
      const error = value.error
      if (error === 'denied' || error === 'restricted' || error === 'timeout' || error === 'bad-args') return { error }
    }
  } catch {
    /* falls through */
  }
  return { error: 'internal' }
}

/**
 * Whether a tool result is a reading of private data: Calendar, reminders, past chats, project
 * documents, external programs or a repository. Such a reading never goes online.
 *
 * @param name - the `tool_name` of a message
 * @returns true for a private reading
 */
export const isPrivateReading = (name: string | undefined): boolean =>
  name === CALENDAR_TOOL ||
  name === REMINDERS_TOOL ||
  // Pieces of past chats may hold such readings too.
  name === 'cerca_ricordi' ||
  // The pieces of the project documents never go online either.
  name === 'cerca_documenti' ||
  // A sum on a project document is a reading of it.
  name === 'somma_colonne' ||
  isMcpName(name) ||
  isCodingName(name)

/**
 * The chat as the model should see it: with an online model the readings of the Calendar, of
 * the Reminders app, of external programs and of a repository (Coding) are replaced by a note, so what was read earlier never leaves the computer.
 *
 * @param messages - the chat context
 * @param online - the model is not on this computer (`externalService` is not null)
 * @param note - what takes the place of a reading
 * @returns the same messages, or a copy with the readings replaced
 */
export function withoutCalendar<T extends { tool_name?: string; content: string }>(
  messages: T[],
  online: boolean,
  note: string
): T[] {
  if (!online) return messages
  return messages.map((message) => (isPrivateReading(message.tool_name) ? { ...message, content: note } : message))
}
