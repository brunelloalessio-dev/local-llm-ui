/**
 * The calendars (or the reminder lists) a proposed event can go into, as the Mac's helper lists
 * them. They are put on the card when it is made; the one picked there is checked against them.
 */
import { CALENDAR_CHOICES_MAX, CALENDAR_ID_MAX, EVENT_OVERLAP_TITLE_MAX } from './limits'
import { isObject, oneLine, trimmedText } from './validate'

/** What was chosen on an event card before «Add»: the repetition, the alert and the calendar. */
export type EventPicks = {
  repeat?: string
  alert?: string
  calendarId?: string
  /** On a card with more than one event: the ticked ones with their repetition (`eventPicksText`). */
  events?: string
  /** On a card that can go either way: `reminder` or `event`. */
  kind?: string
}

/** One calendar or list: its id in the Mac's Calendar, its name, its colour (`#rrggbb`) and whether it is the default. */
export type CalendarChoice = { id: string; title: string; color: string; default: boolean }

/**
 * Reads the list printed by `calendar-helper calendars`, checking each entry.
 *
 * @param text - the helper's stdout
 * @returns the calendars one can add to, the default first; empty when anything is off
 * @example parseCalendarList('{"calendars":[{"id":"A1","title":"Casa","color":"#1badf8","default":true}]}')
 */
export function parseCalendarList(text: string): CalendarChoice[] {
  try {
    const value: unknown = JSON.parse(text.trim().split('\n').pop() ?? '')
    if (!isObject(value) || !Array.isArray(value.calendars)) return []
    return value.calendars
      .filter(isObject)
      .map((item) => ({
        id: trimmedText(item.id, CALENDAR_ID_MAX),
        title: oneLine(item.title, EVENT_OVERLAP_TITLE_MAX),
        color: typeof item.color === 'string' && /^#[0-9a-f]{6}$/i.test(item.color) ? item.color : '',
        default: item.default === true
      }))
      .filter((item) => item.id && item.title)
      .slice(0, CALENDAR_CHOICES_MAX)
  } catch {
    return []
  }
}

/**
 * The calendar picked on a card, if it is one of those the card offered.
 * ! The id comes from the screen, maybe a phone: only an id the computer listed itself is passed on.
 *
 * @param picked - the id sent with «Add», or nothing
 * @param offered - the calendars on the card
 * @returns the calendar, or undefined for the default one
 */
export function pickedCalendar(picked: unknown, offered: CalendarChoice[] | undefined): CalendarChoice | undefined {
  if (typeof picked !== 'string' || !picked) return undefined
  return offered?.find((calendar) => calendar.id === picked)
}
