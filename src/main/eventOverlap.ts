// Reads the calendar around an event the model proposes, to say on the card what it overlaps.
// ! Only where the model could read the calendar itself (`calendarBlock` null or only Web on): what
// ! is read goes on the card for the person, never to the model or the web.
import { CALENDAR_MAX_DAYS } from '../shared/limits'
import type { EventProposal } from '../shared/calendarEvent'
import { dayOffset, overlapsOf, type Overlap } from '../shared/eventOverlap'
import type { Settings } from '../shared/types'
import { readCalendar } from './calendar'
import { readCalendarFeed } from './calendarFeed'

/**
 * The appointments that overlap a proposed event, from the Mac's Calendar or the private address.
 *
 * @param proposal The event proposed; reminders and all-day events never overlap.
 * @param settings For the private address, on the computers without the Mac's Calendar.
 * @param signal Stop ends the reading.
 * @param now The moment «today» is counted from.
 * @returns The overlaps, or none when there are none or the calendar cannot be read.
 */
export async function overlapsFor(
  proposal: EventProposal,
  settings: Settings,
  signal: AbortSignal,
  now = new Date()
): Promise<Overlap[]> {
  if (proposal.allDay || proposal.reminder) return []
  const first = dayOffset(proposal, now)
  const last = dayOffset({ start: proposal.end }, now)
  if (first < 0 || last > CALENDAR_MAX_DAYS) return []
  try {
    const reading =
      process.platform === 'darwin'
        ? await readCalendar(first, last, signal)
        : await readCalendarFeed(settings.calendarUrl, first, last, signal)
    if (reading === 'no-helper' || 'error' in reading) return []
    return overlapsOf(proposal, reading.events)
  } catch {
    // A warning that cannot be read is no reason to lose the card.
    return []
  }
}
