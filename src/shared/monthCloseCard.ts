/**
 * The card under the month-end table: one reminder, or event, for each deadline still to come.
 * Fioca builds it from the rows of the table, without a model; nothing is written until «Add».
 */
import type { EventOnMessage, EventProposal } from './calendarEvent'
import { EVENT_TITLE_MAX, MONTH_CLOSE_ROWS_MAX } from './limits'
import type { MonthCloseRow } from './monthClose'
import { oneLine } from './validate'

/**
 * A day packed as a number back to `yyyy-MM-dd`.
 *
 * @param order - year, month and day packed, as the rows carry it
 * @returns the day, or null when the calendar has no such day (31 November)
 */
function dayOf(order: number): string | null {
  const [year, month, day] = [Math.floor(order / 10_000), Math.floor(order / 100) % 100, order % 100]
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCMonth() === month - 1 ? date.toISOString().slice(0, 10) : null
}

/**
 * The proposal of one row: what and how much as the title, the document as the note.
 *
 * @param row - the row of the table
 * @param day - its day
 * @returns an all-day proposal
 */
function proposalOf(row: MonthCloseRow, day: string): EventProposal {
  const title = oneLine(row.amount ? `${row.what} · ${row.amount}` : row.what, EVENT_TITLE_MAX)
  const notes = row.page === null ? row.document : `${row.document} · p. ${row.page}`
  return { title, start: day, end: day, allDay: true, notes }
}

/**
 * The events of the card: the rows shown in the table whose day is today or later.
 *
 * @param rows - all the rows of the closing
 * @param now - the day the closing is for
 * @param reminders - true where there is a Reminders app: the card starts as reminders and can switch
 * @returns the events, empty when nothing is left to come
 */
export function monthCloseEvents(rows: MonthCloseRow[], now: Date, reminders: boolean): EventOnMessage[] {
  const today = now.getFullYear() * 10_000 + (now.getMonth() + 1) * 100 + now.getDate()
  const events: EventOnMessage[] = rows.slice(0, MONTH_CLOSE_ROWS_MAX).flatMap((row) => {
    const day = row.order >= today ? dayOf(row.order) : null
    if (!day) return []
    const proposal = proposalOf(row, day)
    // ! A computer that is not a Mac opens a file for an event and has no Reminders to switch to.
    return [
      {
        proposal: reminders ? { ...proposal, reminder: true } : { ...proposal, opensFile: true },
        state: 'proposed' as const
      }
    ]
  })
  if (reminders && events[0]) events[0] = { ...events[0], other: {} }
  return events
}
