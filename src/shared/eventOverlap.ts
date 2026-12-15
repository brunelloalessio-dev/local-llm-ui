/**
 * Which appointments already in the calendar overlap an event the model proposes. Shown on the card
 * only, to the person: the model does not get them.
 */
import type { CalendarEvent } from './calendar'
import type { EventProposal } from './calendarEvent'
import { EVENT_OVERLAP_TITLE_MAX, EVENT_OVERLAPS_MAX } from './limits'
import { cutText } from './validate'

/** An appointment that overlaps: its title and its times on the day of the proposal (`HH:mm`). */
export type Overlap = { title: string; from: string; to: string }

/**
 * The day of a proposal counted from today, the way the Calendar helper and the feed count it.
 *
 * @param proposal The event proposed.
 * @param now The moment «today» is counted from.
 * @returns 0 for today, 1 for tomorrow; negative in the past.
 * @example dayOffset({ start: '2026-12-16 10:00' } as EventProposal, new Date(2026, 11, 15, 22)) // 1
 */
export function dayOffset(proposal: Pick<EventProposal, 'start'>, now: Date): number {
  const [year, month, day] = proposal.start.slice(0, 10).split('-').map(Number)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  // Rounded: a day with a clock change lasts 23 or 25 hours.
  return Math.round((new Date(year, month - 1, day).getTime() - today.getTime()) / 86_400_000)
}

/**
 * The timed appointments that share some time with a timed proposal. All-day ones (birthdays,
 * holidays) are left out on both sides: they do not take the hours.
 * ! Times are `yyyy-MM-dd HH:mm` on both sides, so they compare as text.
 *
 * @param proposal The event proposed.
 * @param events The events of the days it covers, as read.
 * @returns At most `EVENT_OVERLAPS_MAX`, earliest first.
 * @example overlapsOf(dentist10to11, [meeting1030to1130]) // [{ title: 'Riunione', from: '10:30', to: '11:30' }]
 */
export function overlapsOf(proposal: EventProposal, events: CalendarEvent[]): Overlap[] {
  if (proposal.allDay || proposal.reminder) return []
  const day = proposal.start.slice(0, 10)
  return events
    .filter((event) => !event.allDay && event.start < proposal.end && proposal.start < event.end)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, EVENT_OVERLAPS_MAX)
    .map((event) => ({
      title: cutText(event.title, EVENT_OVERLAP_TITLE_MAX) || '…',
      // An appointment that starts the day before or ends the day after shows only its date there.
      from: event.start.startsWith(day) ? event.start.slice(11) : event.start.slice(0, 10),
      to: event.end.startsWith(day) ? event.end.slice(11) : event.end.slice(0, 10)
    }))
}
