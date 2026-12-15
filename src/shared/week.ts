/**
 * This week, Monday to Sunday, for the sheet that lists the Mac's events and reminders.
 * Pure dates: the reading itself stays on the computer.
 */
import type { CalendarEvent } from './calendar'
import type { ReminderItem } from './reminders'

/** What the window gets back. Not an operation: no other device can ask for the week. */
export type WeekAnswer = {
  /** False away from the Mac: the sheet says the Calendar is not there. */
  here: boolean
  /** Both switches are off, so nothing was read. */
  off: boolean
  /** The Mac refused the permission. */
  denied: boolean
  /** A reading failed for another reason, so an empty day is not "nothing on". */
  failed: boolean
  /** The helper stopped at its cap: the sheet is not the whole week. */
  cut: boolean
  /** Monday to Sunday, `yyyy-MM-dd`. */
  keys: string[]
  items: WeekItem[]
}

/** One line of the week: an event or a reminder that falls on a day of it. */
export type WeekItem = {
  day: string
  kind: 'event' | 'reminder'
  title: string
  /**
   * A clock or a range (`10:00` or `10:00–11:30`). Empty when this day has no clock:
   * an all-day event, a middle day, or a reminder without a time.
   */
  time: string
  /** True only for an all-day event. An empty clock is not the same thing. */
  allDay: boolean
  place: string
}

/**
 * Monday to Sunday of the week that contains `now`, as day offsets from today and as dates.
 *
 * @param now - the day the sheet is opened
 * @returns the first and last offset, and the seven dates `yyyy-MM-dd` from Monday
 * @example weekSpan(new Date(2026, 11, 16)).keys[0] // '2026-12-14'
 */
export function weekSpan(now: Date): { first: number; last: number; keys: string[] } {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const monday = today.getDay() === 0 ? -6 : 1 - today.getDay()
  const keys = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(today)
    day.setDate(today.getDate() + monday + index)
    const month = String(day.getMonth() + 1).padStart(2, '0')
    const date = String(day.getDate()).padStart(2, '0')
    return `${day.getFullYear()}-${month}-${date}`
  })
  return { first: monday, last: monday + 6, keys }
}

/** The `yyyy-MM-dd` at the start of a Calendar or Reminders stamp. */
function dayOf(stamp: string): string {
  return /^(\d{4}-\d{2}-\d{2})/.exec(stamp)?.[1] ?? ''
}

/** `HH:mm` when the stamp has a time. */
function timeOf(stamp: string): string {
  return / (\d{2}:\d{2})/.exec(stamp)?.[1] ?? ''
}

/** The day before a `yyyy-MM-dd`, used when a timed event ends at midnight. */
function dayBefore(key: string): string {
  const [year, month, day] = key.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() - 1)
  const nextMonth = String(date.getMonth() + 1).padStart(2, '0')
  const nextDay = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${nextMonth}-${nextDay}`
}

/**
 * The last day an event still occupies. An all-day event's end is already that day.
 * A timed event that ends at midnight has finished as that day begins.
 *
 * @param event - one event from the Calendar
 * @returns `yyyy-MM-dd`
 */
function lastDay(event: CalendarEvent): string {
  const start = dayOf(event.start)
  const end = dayOf(event.end)
  if (!end || end < start) return start
  if (!event.allDay && timeOf(event.end) === '00:00' && end > start) return dayBefore(end)
  return end
}

/**
 * The clock to show on one day of a timed event: the start, the end, or the range when both
 * fall on that day. A middle day has none. An all-day event never has one.
 *
 * @param event - one event from the Calendar
 * @param day - the day of the line, `yyyy-MM-dd`
 * @param start - the day the event starts
 * @param end - the last day it still occupies
 * @returns the clock, or `''`
 */
function clock(event: CalendarEvent, day: string, start: string, end: string): string {
  if (event.allDay) return ''
  const from = timeOf(event.start)
  // Ending at midnight means the next day has already started, so that clock is not this day's end.
  const to = timeOf(event.end) === '00:00' && dayOf(event.end) > start ? '' : timeOf(event.end)
  if (day === start && day === end) return to && to !== from ? `${from}–${to}` : from
  if (day === start) return from
  if (day === end) return to
  return ''
}

/**
 * The events and reminders that fall on this Monday-to-Sunday. Anything outside the week is left out.
 *
 * @param now - the day the sheet is opened
 * @param events - what the Calendar returned
 * @param reminders - what the Reminders app returned
 * @returns the lines, Monday first, and by time inside a day
 */
export function weekItems(now: Date, events: CalendarEvent[], reminders: ReminderItem[]): WeekItem[] {
  const days = weekSpan(now).keys
  const items: WeekItem[] = []
  for (const event of events) {
    const start = dayOf(event.start)
    const end = lastDay(event)
    for (const day of days) {
      if (day < start || day > end) continue
      items.push({
        day,
        kind: 'event',
        title: event.title,
        time: clock(event, day, start, end),
        allDay: event.allDay,
        place: event.calendar
      })
    }
  }
  for (const reminder of reminders) {
    const day = dayOf(reminder.due)
    if (!days.includes(day)) continue
    items.push({
      day,
      kind: 'reminder',
      title: reminder.title,
      time: timeOf(reminder.due),
      allDay: false,
      place: reminder.list
    })
  }
  return items.sort(
    (a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time) || a.title.localeCompare(b.title)
  )
}
