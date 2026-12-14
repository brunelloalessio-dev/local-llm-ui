/**
 * A private calendar address (Google, Outlook) as text, and one event as a file to open.
 * No network here: the computer fetches the address and this only reads the text.
 */
import { CALENDAR_MAX_EVENTS, CALENDAR_URL_MAX } from './limits'
import type { CalendarEvent, CalendarReading } from './calendar'
import type { EventProposal } from './calendarEvent'
import { oneLine, trimmedText } from './validate'

const DAY_MS = 86_400_000
/** How far before the window a repeating event is still walked, so a weekly one from years ago is found. */
const REPEAT_DAYS = 20_000
const WEEKDAY: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 }

/** One event taken from the text, before it is repeated into the days that were asked for. */
type RawEvent = {
  title: string
  startDay: number
  endDay: number
  startTime: string | null
  endTime: string | null
  allDay: boolean
  location: string
  rule: Repeat | null
  exdates: Set<number>
  /** Names the event, so a moved happening finds the repeating one it belongs to. */
  uid: string
  /** The day this one takes the place of, when it is a single happening moved or cancelled out of a repeating event. */
  replaces: number | null
  cancelled: boolean
}

/** A repeat rule small enough for the calendars people actually share. */
type Repeat = {
  freq: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
  interval: number
  count: number | null
  until: number | null
  byday: number[] | null
}

/**
 * The address to fetch, or null when it is not a private calendar link.
 * `webcal` is the same link with another name, so it becomes https. A password in the address is refused.
 *
 * @param value - what was saved, not trusted
 * @returns the https address, or null
 * @example feedUrl('webcal://calendar.example/a.ics') // 'https://calendar.example/a.ics'
 */
export function feedUrl(value: string): string | null {
  const text = value.trim()
  if (!text || text.length > CALENDAR_URL_MAX) return null
  const rewritten = text.replace(/^webcals:/i, 'https:').replace(/^webcal:/i, 'https:')
  try {
    const url = new URL(rewritten)
    if (url.protocol !== 'https:' || url.username || url.password) return null
    return url.toString()
  } catch {
    return null
  }
}

/**
 * Joins a line that the calendar broke in two. A line that continues starts with a space.
 *
 * @param text - the calendar text
 * @returns one property per line
 */
function unfold(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n[ \t]/g, '')
}

/**
 * The events in the text, each as the block between its markers.
 *
 * @param text - the calendar text
 * @returns the blocks, without the markers
 */
function eventBlocks(text: string): string[] {
  const source = unfold(text)
  const blocks: string[] = []
  let from = 0
  while (from < source.length) {
    const start = source.indexOf('BEGIN:VEVENT', from)
    if (start < 0) break
    const end = source.indexOf('END:VEVENT', start)
    if (end < 0) break
    blocks.push(source.slice(start + 'BEGIN:VEVENT'.length, end))
    from = end + 'END:VEVENT'.length
  }
  return blocks
}

/**
 * One property: the name, the parameters and the value. The value starts at the first colon.
 *
 * @param line - one unfolded line
 * @returns the parts, or null when the line has no colon
 */
function property(line: string): { name: string; params: string; value: string } | null {
  const colon = line.indexOf(':')
  if (colon < 0) return null
  const [name, ...rest] = line.slice(0, colon).split(';')
  return { name: name.toUpperCase(), params: rest.join(';'), value: line.slice(colon + 1) }
}

/**
 * A parameter of a property, such as the time zone.
 *
 * @param params - the part before the colon, without the name
 * @param key - the parameter
 * @returns its value, or empty
 */
function param(params: string, key: string): string {
  const found = new RegExp(`(?:^|;)${key}=([^;]+)`, 'i').exec(params)
  return found ? found[1] : ''
}

/**
 * Puts back the characters a calendar escapes.
 *
 * @param value - the raw value
 * @returns the text
 */
function unescapeIcs(value: string): string {
  return value.replace(/\\n/gi, ' ').replace(/\\([;,\\])/g, '$1')
}

/**
 * A calendar day as a number of days since 1970, so ranges can be compared without clocks.
 *
 * @param year - the year
 * @param month - the month, 1 to 12
 * @param day - the day
 * @returns the day number, or null when that day does not exist
 */
function dayNumber(year: number, month: number, day: number): number | null {
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return date.getTime() / DAY_MS
}

/**
 * The day number of a moment on this computer.
 *
 * @param date - the moment
 * @returns its local day
 */
function localDay(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS
}

/**
 * Writes a day number as `yyyy-MM-dd`.
 *
 * @param day - the day number
 * @returns the date
 */
function dayText(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10)
}

/**
 * How far a named time zone is from UTC at one moment, in milliseconds.
 * Two passes, because the offset can change on the day the clocks move.
 *
 * @param timeZone - an IANA name, such as `Europe/Rome`
 * @param utc - the moment
 * @returns the offset, or null when the name is not a zone
 */
function zoneOffset(timeZone: string, utc: number): number | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).formatToParts(new Date(utc))
    const pick = (type: string): number => Number(parts.find((part) => part.type === type)?.value)
    const asUtc = Date.UTC(
      pick('year'),
      pick('month') - 1,
      pick('day'),
      pick('hour') % 24,
      pick('minute'),
      pick('second')
    )
    return asUtc - utc
  } catch {
    return null
  }
}

/**
 * A clock time in a named zone, as a moment.
 *
 * @param year - the year
 * @param month - the month, 1 to 12
 * @param day - the day
 * @param hour - the hour
 * @param minute - the minute
 * @param timeZone - the zone of those numbers
 * @returns the moment, or null when the zone is unknown
 */
function inZone(year: number, month: number, day: number, hour: number, minute: number, timeZone: string): Date | null {
  const guess = Date.UTC(year, month - 1, day, hour, minute)
  const first = zoneOffset(timeZone, guess)
  if (first === null) return null
  const second = zoneOffset(timeZone, guess - first)
  return new Date(guess - (second ?? first))
}

/** A date read from a property: the day, the clock time if it had one, and whether it was a whole day. */
type ParsedWhen = { day: number; time: string | null; allDay: boolean }

/**
 * Reads a start or an end. A whole day stays a date; a time in a zone becomes this computer's time.
 *
 * @param value - the value, `20261210T093000` or `20261210`
 * @param params - the parameters, which may name a zone or say it is a date
 * @returns the moment, or null when it is not a date
 */
function parseWhen(value: string, params: string): ParsedWhen | null {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/.exec(value)
  if (!match) return null
  const [year, month, day, hour, minute] = [1, 2, 3, 4, 5].map((index) => Number(match[index]))
  const allDay = /VALUE=DATE/i.test(params) || match[4] === undefined
  if (allDay) {
    const number = dayNumber(year, month, day)
    return number === null ? null : { day: number, time: null, allDay: true }
  }
  const zone = param(params, 'TZID')
  const utc = value.endsWith('Z')
  const moment = zone
    ? inZone(year, month, day, hour, minute, zone)
    : utc
      ? new Date(Date.UTC(year, month - 1, day, hour, minute))
      : null
  if (!moment) {
    const number = dayNumber(year, month, day)
    if (number === null) return null
    return { day: number, time: `${match[4]}:${match[5]}`, allDay: false }
  }
  const pad = (n: number): string => String(n).padStart(2, '0')
  return {
    day: localDay(moment),
    time: `${pad(moment.getHours())}:${pad(moment.getMinutes())}`,
    allDay: false
  }
}

/**
 * The days a weekly event names, such as `MO,TH`. A "first Monday" (`1MO`) is left out.
 *
 * @param value - the BYDAY value
 * @returns the weekdays, or null when none were plain days
 */
function byday(value: string): number[] | null {
  const days = value
    .split(',')
    .map((token) => WEEKDAY[token.trim().toUpperCase()])
    .filter((day): day is number => day !== undefined)
  return days.length ? days : null
}

/**
 * The repeat, from `RRULE`. Anything this does not understand is left as a single event.
 *
 * @param value - the rule
 * @returns the repeat, or null
 */
function parseRule(value: string): Repeat | null {
  const parts = Object.fromEntries(value.split(';').map((part) => part.split('=')))
  const freq = parts.FREQ
  if (freq !== 'DAILY' && freq !== 'WEEKLY' && freq !== 'MONTHLY' && freq !== 'YEARLY') return null
  const interval = Math.max(1, Math.round(Number(parts.INTERVAL)) || 1)
  const count = Number(parts.COUNT)
  const until = parts.UNTIL ? parseWhen(parts.UNTIL, '') : null
  return {
    freq,
    interval,
    count: Number.isFinite(count) && count > 0 ? count : null,
    until: until?.day ?? null,
    byday: parts.BYDAY ? byday(parts.BYDAY) : null
  }
}

/**
 * Whether a day is one of the repeats. The count and the exceptions are applied by the caller.
 *
 * @param rule - the repeat
 * @param start - the first day
 * @param day - the day being asked
 * @returns true when the rule lands on that day
 */
function matches(rule: Repeat, start: number, day: number): boolean {
  if (day < start || (rule.until !== null && day > rule.until)) return false
  if (rule.freq === 'DAILY') return (day - start) % rule.interval === 0
  if (rule.freq === 'WEEKLY') {
    // Weeks start on Monday, as a calendar does when it does not say otherwise.
    const weeks = Math.floor((day + 3) / 7) - Math.floor((start + 3) / 7)
    if (weeks < 0 || weeks % rule.interval !== 0) return false
    const days = rule.byday ?? [new Date(start * DAY_MS).getUTCDay()]
    return days.includes(new Date(day * DAY_MS).getUTCDay())
  }
  const from = new Date(start * DAY_MS)
  const to = new Date(day * DAY_MS)
  if (rule.freq === 'MONTHLY') {
    if (to.getUTCDate() !== from.getUTCDate()) return false
    const months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth()
    return months >= 0 && months % rule.interval === 0
  }
  if (to.getUTCMonth() !== from.getUTCMonth() || to.getUTCDate() !== from.getUTCDate()) return false
  const years = to.getUTCFullYear() - from.getUTCFullYear()
  return years >= 0 && years % rule.interval === 0
}

/**
 * Reads one event block.
 *
 * @param block - the lines between the markers
 * @returns the event, or null when it has no start
 */
function rawEvent(block: string): RawEvent | null {
  let title = ''
  let location = ''
  let start: ParsedWhen | null = null
  let end: ParsedWhen | null = null
  let rule: Repeat | null = null
  let uid = ''
  let replaces: number | null = null
  let cancelled = false
  const exdates = new Set<number>()
  for (const line of block.split('\n')) {
    const item = property(line.trim())
    if (!item) continue
    if (item.name === 'SUMMARY') title = oneLine(unescapeIcs(item.value), 160)
    else if (item.name === 'LOCATION') location = oneLine(unescapeIcs(item.value), 160)
    else if (item.name === 'DTSTART') start = parseWhen(item.value, item.params)
    else if (item.name === 'DTEND') end = parseWhen(item.value, item.params)
    else if (item.name === 'RRULE') rule = parseRule(item.value)
    else if (item.name === 'UID') uid = item.value.trim()
    else if (item.name === 'RECURRENCE-ID') replaces = parseWhen(item.value, item.params)?.day ?? null
    else if (item.name === 'STATUS') cancelled = /^CANCELLED$/i.test(item.value.trim())
    else if (item.name === 'EXDATE') {
      for (const one of item.value.split(',')) {
        const skipped = parseWhen(one, item.params)
        if (skipped) exdates.add(skipped.day)
      }
    }
  }
  if (!start || !title) return null
  // A whole-day end is the morning after the last day, so the last day is the one before.
  const endDay = end ? (end.allDay ? Math.max(start.day, end.day - 1) : end.day) : start.day
  return {
    title,
    startDay: start.day,
    endDay,
    startTime: start.time,
    endTime: end?.time ?? start.time,
    allDay: start.allDay,
    location,
    rule,
    exdates,
    uid,
    replaces,
    cancelled
  }
}

/**
 * Settles the happenings that were moved or cancelled out of a repeating event (`RECURRENCE-ID`): the day they
 * replace is skipped in the repeat, and a moved one stands on its own with its own day and time.
 *
 * @param events - every event of the calendar, repeating ones and single ones together
 * @returns the events to show, with the repeating ones no longer counting the replaced days
 */
function withReplacements(events: RawEvent[]): RawEvent[] {
  const skipped = new Map<string, Set<number>>()
  for (const event of events) {
    if (event.replaces === null || !event.uid) continue
    const days = skipped.get(event.uid) ?? new Set<number>()
    days.add(event.replaces)
    skipped.set(event.uid, days)
  }
  return events
    .filter((event) => !event.cancelled)
    .map((event) => {
      const days = event.replaces === null && event.uid ? skipped.get(event.uid) : undefined
      return days ? { ...event, exdates: new Set([...event.exdates, ...days]) } : event
    })
}

/**
 * The days one event occupies inside the window.
 *
 * @param event - the event
 * @param first - the first day of the window
 * @param last - the last day
 * @returns the start day of each time it happens
 */
function occurrences(event: RawEvent, first: number, last: number): number[] {
  if (!event.rule) return event.endDay < first || event.startDay > last ? [] : [event.startDay]
  const found: number[] = []
  const limit = event.rule.count ?? Number.POSITIVE_INFINITY
  let seen = 0
  const stop = Math.min(last, event.startDay + REPEAT_DAYS)
  for (let day = event.startDay; day <= stop && seen < limit; day += 1) {
    if (!matches(event.rule, event.startDay, day)) continue
    seen += 1
    if (event.exdates.has(day) || day < first) continue
    found.push(day)
  }
  return found
}

/**
 * One happening as the shape the rest of the Calendar already uses.
 *
 * @param event - the event
 * @param day - the day it happens
 * @returns the event
 */
function toCalendar(event: RawEvent, day: number): CalendarEvent {
  const span = event.endDay - event.startDay
  const start = event.allDay ? dayText(day) : `${dayText(day)} ${event.startTime}`
  const endDay = day + span
  const end = event.allDay ? dayText(endDay) : `${dayText(endDay)} ${event.endTime}`
  return {
    title: event.title,
    start,
    end,
    allDay: event.allDay,
    calendar: '',
    ...(event.location ? { location: event.location } : {})
  }
}

/**
 * The events of a private calendar that fall in the days asked for, counted from today.
 *
 * @param text - the calendar text
 * @param first - the first day, counted from today
 * @param last - the last day
 * @param today - the day the count starts from, so a test can choose one
 * @returns the reading, cut at `CALENDAR_MAX_EVENTS`
 */
export function readingFromFeed(text: string, first: number, last: number, today = new Date()): CalendarReading {
  const start = localDay(today) + first
  const end = localDay(today) + last
  const events = withReplacements(
    eventBlocks(text)
      .map(rawEvent)
      .filter((event): event is RawEvent => event !== null)
  )
    .flatMap((event) => occurrences(event, start, end).map((day) => toCalendar(event, day)))
    .sort((a, b) => a.start.localeCompare(b.start))
  return {
    events: events.slice(0, CALENDAR_MAX_EVENTS),
    total: events.length,
    cut: events.length > CALENDAR_MAX_EVENTS
  }
}

/**
 * Writes a text so a calendar file cannot be broken by a title.
 *
 * @param value - the text
 * @returns the escaped text
 */
function escapeIcs(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,')
}

/**
 * A day written as a calendar file wants it, `20261210`.
 *
 * @param iso - `yyyy-MM-dd`
 * @returns the compact day
 */
function compactDay(iso: string): string {
  return iso.slice(0, 10).replace(/-/g, '')
}

/**
 * The day after a date, for the end of a whole-day event: the file ends on the morning after.
 *
 * @param iso - `yyyy-MM-dd`
 * @returns the next day, compact
 */
function nextCompactDay(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number)
  return compactDay(dayText((dayNumber(year, month, day) ?? 0) + 1))
}

/**
 * One proposed event as a calendar file. The times stay as the user said them, with no zone,
 * so the calendar that opens the file reads them as its own.
 *
 * @param event - the proposal
 * @returns the file
 */
export function icsForEvent(event: EventProposal): string {
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Fioca//Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@fioca`,
    `DTSTAMP:${stamp}`,
    `SUMMARY:${escapeIcs(event.title)}`
  ]
  if (event.allDay) {
    lines.push(`DTSTART;VALUE=DATE:${compactDay(event.start)}`, `DTEND;VALUE=DATE:${nextCompactDay(event.end)}`)
  } else {
    const clock = (value: string): string => `${compactDay(value)}T${value.slice(11, 16).replace(':', '')}00`
    lines.push(`DTSTART:${clock(event.start)}`, `DTEND:${clock(event.end)}`)
  }
  if (event.location) lines.push(`LOCATION:${escapeIcs(event.location)}`)
  if (event.notes) lines.push(`DESCRIPTION:${escapeIcs(event.notes)}`)
  if (event.repeat) lines.push(`RRULE:FREQ=${event.repeat.toUpperCase()}`)
  lines.push('END:VEVENT', 'END:VCALENDAR')
  return `${lines.join('\r\n')}\r\n`
}

/**
 * The address as it is saved: a usable one is rewritten to https, anything else is kept
 * so the person can correct it, cut to the limit.
 *
 * @param value - the address from disk or from the form
 * @returns the address to store
 */
export function savedCalendarUrl(value: unknown): string {
  const text = trimmedText(value, CALENDAR_URL_MAX)
  return feedUrl(text) ?? text
}
