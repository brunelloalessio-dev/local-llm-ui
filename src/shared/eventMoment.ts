/**
 * The day and time of a proposed event, changed by hand on its card before «Add».
 */
import { alertsFor, wallClock, wallText, type EventProposal } from './calendarEvent'
import { EVENT_MAX_MINUTES } from './limits'
import { trimmedText } from './validate'

/** What the card lets one pick. The times stay remembered while «All day» is on. */
export type Moment = {
  /** `yyyy-MM-dd`. */
  day: string
  /** `HH:mm`; for a reminder, its time. */
  from: string
  /** `HH:mm`; earlier than `from` means the day after. */
  to: string
  allDay: boolean
}

const DAY = 1440

/** The times offered when an event that lasted all day gets one. */
const FIRST_TIMES = { from: '09:00', to: '10:00' }

/**
 * The time one hour later, for something that had no end.
 *
 * @param time - `HH:mm`
 * @returns `HH:mm`, past midnight the day after
 * @example hourAfter('23:30') // '00:30'
 */
export function hourAfter(time: string): string {
  return `${String((Number(time.slice(0, 2)) + 1) % 24).padStart(2, '0')}${time.slice(2)}`
}

/**
 * Reads the moment of a proposal.
 *
 * @param proposal - the event or reminder
 * @returns its day, times and whether it lasts all day
 * @example momentOf({ start: '2026-12-23 15:00', end: '2026-12-23 16:00', allDay: false }) // from 15:00 to 16:00
 */
export function momentOf(proposal: Pick<EventProposal, 'start' | 'end' | 'allDay'>): Moment {
  const day = proposal.start.slice(0, 10)
  if (proposal.allDay) return { day, ...FIRST_TIMES, allDay: true }
  const from = proposal.start.slice(11, 16)
  // A reminder starts and ends together: moved as an event it must not last a whole day.
  const to = proposal.end === proposal.start ? hourAfter(from) : proposal.end.slice(11, 16)
  return { day, from, to, allDay: false }
}

/**
 * The proposal at another moment. An all-day event keeps its number of days, and an alert that no
 * longer fits («15 minutes before» on a whole day) goes away.
 *
 * @param proposal - the event or reminder
 * @param moment - the day and times picked
 * @returns the proposal moved, or as it was when the moment does not exist
 */
export function movedTo(proposal: EventProposal, moment: Moment): EventProposal {
  const day = wallClock(moment.day)
  if (!day) return proposal
  if (moment.allDay) {
    const [first, last] = [wallClock(proposal.start.slice(0, 10)), wallClock(proposal.end.slice(0, 10))]
    const length = proposal.allDay && first && last ? last.minutes - first.minutes : 0
    return placed(proposal, wallText(day.minutes, true), wallText(day.minutes + length, true), true)
  }
  const [from, to] = [wallClock(`${moment.day} ${moment.from}`), wallClock(`${moment.day} ${moment.to}`)]
  if (!from || !to) return proposal
  const end = proposal.reminder ? from.minutes : to.minutes > from.minutes ? to.minutes : to.minutes + DAY
  return placed(proposal, wallText(from.minutes, false), wallText(end, false), false)
}

/**
 * Writes the moment of a proposal for the request, without the `:` and `,` that separate the ticks.
 *
 * @param proposal - the event as it is on the card
 * @returns start and end
 * @example momentText(dentist) // '20261223T1500/20261223T1600'
 */
export function momentText(proposal: Pick<EventProposal, 'start' | 'end'>): string {
  return [proposal.start, proposal.end].map((text) => text.replace(/[-:]/g, '').replace(' ', 'T')).join('/')
}

/**
 * Moves a proposal to the moment written in a request.
 *
 * @param proposal - the event on the card
 * @param text - what `momentText` wrote, not trusted
 * @returns the proposal moved, or null when the moment does not exist or cannot be of an event
 */
export function movedByText(proposal: EventProposal, text: unknown): EventProposal | null {
  const parts = trimmedText(text, 40).split('/')
  const [start, end] = parts.map((part) =>
    wallClock(
      part.replace(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?$/, (_, year, month, day, hour, minute) =>
        hour ? `${year}-${month}-${day} ${hour}:${minute}` : `${year}-${month}-${day}`
      )
    )
  )
  if (parts.length !== 2 || !start || !end || start.timed !== end.timed) return null
  const length = end.minutes - start.minutes
  if (length < 0) return null
  if (start.timed && !proposal.reminder && (length === 0 || length > EVENT_MAX_MINUTES)) return null
  if (proposal.reminder && length !== 0) return null
  return placed(proposal, wallText(start.minutes, !start.timed), wallText(end.minutes, !end.timed), !start.timed)
}

/**
 * Puts a start and an end on a proposal, dropping an alert that does not fit any more.
 *
 * @returns the new proposal
 */
function placed(proposal: EventProposal, start: string, end: string, allDay: boolean): EventProposal {
  const { alert, ...rest } = proposal
  return { ...rest, start, end, allDay, ...(alert && alertsFor(allDay).includes(alert) ? { alert } : {}) }
}
