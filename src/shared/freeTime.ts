import type { CalendarEvent } from './calendar'
import { CALENDAR_FREE_FROM, CALENDAR_FREE_MIN_MINUTES, CALENDAR_FREE_UNTIL } from './limits'

const DAY_MINUTES = 24 * 60
const DAY_MS = 86_400_000

/** One gap inside the day window, `HH:mm` to `HH:mm`. */
export type FreeSpan = { from: string; to: string }

/** One day the program looked at. */
export type DayFree = {
  /** `yyyy-MM-dd`. */
  day: string
  /** Gaps long enough to mention. Empty when the day is full or nothing long enough is left. */
  spans: FreeSpan[]
  /**
   * An all-day event occupies the day, so `spans` stays empty.
   * A timed event that covers the window is not this: that day simply has no span.
   */
  full: boolean
  /** Titles of the all-day events, when `full` is true. */
  allDay: string[]
}

/** What `freeTime` returns. `skipped` means the event list was cut, so the gaps were not computed. */
export type FreeTime = { days: DayFree[]; skipped: boolean }

type Busy = { allDay: string[]; ranges: [number, number][] }

/**
 * The gaps between appointments, inside a fixed part of each day.
 * The model repeats these: it does not work them out. A cut reading returns nothing, because a
 * missing event would look like free time.
 * ! An all-day event's `end` is its last day, included, as the helper and the private feed both
 * hand it over. Timed events are clipped to each day between `CALENDAR_FREE_FROM` and
 * `CALENDAR_FREE_UNTIL`. On today, the window starts at the current minute.
 *
 * @param events - the events of one reading, already checked
 * @param first - first day counted from today
 * @param last - last day counted from today, included
 * @param cut - the reading kept only the nearest events
 * @param now - the moment "today" is counted from, so a test can choose one
 * @returns one entry per day, or `skipped` when the list was cut
 * @example freeTime([], 1, 1, false, new Date(2026, 11, 9, 7, 0)).days[0].spans[0].from // '08:00'
 */
export function freeTime(
  events: CalendarEvent[],
  first: number,
  last: number,
  cut: boolean,
  now = new Date()
): FreeTime {
  if (cut) return { days: [], skipped: true }
  const busy = collectBusy(events, first, last, now)
  const days: DayFree[] = []
  for (let offset = first; offset <= last; offset++) days.push(dayFree(offset, busy.get(offset), now))
  return { days, skipped: false }
}

/**
 * The `libero` array the model reads. A day that has `tutto_il_giorno` is taken by an all-day event,
 * even when that list is empty. A day with an empty `spazi` and no `tutto_il_giorno` has no gap long enough.
 *
 * @param days - the days from `freeTime`
 * @returns the field to put next to the events
 */
export function freeFields(days: DayFree[]): { giorno: string; spazi: string[]; tutto_il_giorno?: string[] }[] {
  return days.map((day) => ({
    giorno: day.day,
    spazi: day.spans.map((span) => `${span.from}–${span.to}`),
    ...(day.full ? { tutto_il_giorno: day.allDay } : {})
  }))
}

/**
 * Busy time of each day in the range, in minutes from midnight.
 *
 * @param events - the events of the reading
 * @param first - first day counted from today
 * @param last - last day counted from today
 * @param now - the moment "today" is counted from
 * @returns the days that have something on them
 */
function collectBusy(events: CalendarEvent[], first: number, last: number, now: Date): Map<number, Busy> {
  const busy = new Map<number, Busy>()
  for (const event of events) {
    if (event.allDay) addAllDay(event, first, last, now, busy)
    else addTimed(event, first, last, now, busy)
  }
  return busy
}

/**
 * One day of the answer: full, or the gaps that are long enough.
 *
 * @param offset - the day counted from today
 * @param entry - what is busy that day, if anything
 * @param now - the moment "today" is counted from
 * @returns the day
 */
function dayFree(offset: number, entry: Busy | undefined, now: Date): DayFree {
  const day = dayKey(now, offset)
  if (entry && entry.allDay.length > 0) return { day, spans: [], full: true, allDay: entry.allDay.filter(Boolean) }
  const start =
    offset === 0 ? Math.max(CALENDAR_FREE_FROM * 60, now.getHours() * 60 + now.getMinutes()) : CALENDAR_FREE_FROM * 60
  const end = CALENDAR_FREE_UNTIL * 60
  if (start >= end) return { day, spans: [], full: false, allDay: [] }
  const clipped = clip(entry?.ranges ?? [], start, end)
  return { day, spans: gaps(merge(clipped), start, end), full: false, allDay: [] }
}

/**
 * Marks each day of an all-day event as taken. The end date is the last day, included.
 *
 * @param event - the all-day event
 * @param first - first day of the reading
 * @param last - last day of the reading
 * @param now - the moment "today" is counted from
 * @param busy - the days collected so far
 */
function addAllDay(event: CalendarEvent, first: number, last: number, now: Date, busy: Map<number, Busy>): void {
  const start = dayOffset(event.start, now)
  const end = dayOffset(event.end, now)
  if (start === null) return
  const lastDay = end === null || end < start ? start : end
  for (let offset = Math.max(start, first); offset <= Math.min(lastDay, last); offset++) {
    entryOf(busy, offset).allDay.push(event.title)
  }
}

/**
 * Adds a timed event, split at midnight, and only the days of this reading.
 *
 * @param event - the timed event
 * @param first - first day of the reading
 * @param last - last day of the reading
 * @param now - the moment "today" is counted from
 * @param busy - the days collected so far
 */
function addTimed(event: CalendarEvent, first: number, last: number, now: Date, busy: Map<number, Busy>): void {
  const start = point(event.start, now)
  const end = point(event.end, now)
  if (!start || !end) return
  let cursor = start.offset * DAY_MINUTES + start.minutes
  const endAbs = end.offset * DAY_MINUTES + end.minutes
  if (endAbs <= cursor) return
  const stop = Math.min(endAbs, (last + 1) * DAY_MINUTES)
  if (cursor < first * DAY_MINUTES) cursor = first * DAY_MINUTES
  while (cursor < stop) {
    const offset = Math.floor(cursor / DAY_MINUTES)
    const minute = cursor - offset * DAY_MINUTES
    const next = Math.min(stop, (offset + 1) * DAY_MINUTES)
    entryOf(busy, offset).ranges.push([minute, minute + (next - cursor)])
    cursor = next
  }
}

/**
 * The day a date falls on, counted from today.
 *
 * @param text - `yyyy-MM-dd`, with or without a time
 * @param now - the moment "today" is counted from
 * @returns the offset, or null when `text` is not a date
 */
function dayOffset(text: string, now: Date): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  if (Number.isNaN(date.getTime())) return null
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((date.getTime() - today.getTime()) / DAY_MS)
}

/**
 * A moment as a day offset plus minutes from midnight.
 *
 * @param text - `yyyy-MM-dd HH:mm`, or a date alone (midnight)
 * @param now - the moment "today" is counted from
 * @returns the point, or null when `text` is not a date
 */
function point(text: string, now: Date): { offset: number; minutes: number } | null {
  const offset = dayOffset(text, now)
  if (offset === null) return null
  const time = / (\d{2}):(\d{2})$/.exec(text)
  const minutes = time ? Number(time[1]) * 60 + Number(time[2]) : 0
  if (minutes < 0 || minutes >= DAY_MINUTES) return null
  return { offset, minutes }
}

/**
 * The entry for one day, created the first time something falls on it.
 *
 * @param busy - the days collected so far
 * @param offset - the day counted from today
 * @returns the entry, to fill in
 */
function entryOf(busy: Map<number, Busy>, offset: number): Busy {
  const found = busy.get(offset)
  if (found) return found
  const created: Busy = { allDay: [], ranges: [] }
  busy.set(offset, created)
  return created
}

/**
 * `yyyy-MM-dd` of a day counted from today.
 *
 * @param now - the moment "today" is counted from
 * @param offset - the day
 * @returns the date
 */
function dayKey(now: Date, offset: number): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/**
 * Keeps the part of each range that falls inside the window.
 *
 * @param ranges - minutes from midnight, end not included
 * @param start - the window opens
 * @param end - the window closes
 * @returns the pieces inside
 */
function clip(ranges: [number, number][], start: number, end: number): [number, number][] {
  return ranges
    .map(([from, to]): [number, number] => [Math.max(from, start), Math.min(to, end)])
    .filter(([from, to]) => to > from)
}

/**
 * Joins ranges that touch or overlap.
 *
 * @param ranges - already clipped to the window
 * @returns the same time, in fewer ranges
 */
function merge(ranges: [number, number][]): [number, number][] {
  const sorted = [...ranges].sort((left, right) => left[0] - right[0] || left[1] - right[1])
  const out: [number, number][] = []
  for (const range of sorted) {
    const last = out.at(-1)
    if (!last || range[0] > last[1]) out.push([range[0], range[1]])
    else last[1] = Math.max(last[1], range[1])
  }
  return out
}

/**
 * The stretches of the window that are not busy and are long enough to mention.
 *
 * @param busy - merged ranges inside the window
 * @param start - the window opens, in minutes from midnight
 * @param end - the window closes
 * @returns the gaps
 */
function gaps(busy: [number, number][], start: number, end: number): FreeSpan[] {
  const found: FreeSpan[] = []
  let cursor = start
  for (const [from, to] of busy) {
    if (from - cursor >= CALENDAR_FREE_MIN_MINUTES) found.push({ from: hhmm(cursor), to: hhmm(from) })
    if (to > cursor) cursor = to
  }
  if (end - cursor >= CALENDAR_FREE_MIN_MINUTES) found.push({ from: hhmm(cursor), to: hhmm(end) })
  return found
}

/**
 * Minutes from midnight as `HH:mm`.
 *
 * @param minutes - 0 to 24 hours
 * @returns the clock time
 * @example hhmm(8 * 60) // '08:00'
 */
function hhmm(minutes: number): string {
  const hour = Math.floor(minutes / 60)
  const minute = minutes % 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}
