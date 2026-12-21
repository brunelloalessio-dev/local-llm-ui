import { execFile } from 'child_process'
import { nativeHelperPath } from './nativeHelper'
import { parseCalendarReading, type CalendarReading } from '../shared/calendar'
import { accessReport, type AccessReport } from '../shared/whyNot'
import { openEventFile } from './calendarFile'
import { parseRemindersReading, type RemindersFilter, type RemindersReading } from '../shared/reminders'
import { parseCreation, type CreationResult, type EventProposal, alertMinutes } from '../shared/calendarEvent'
import { parseCalendarList, type CalendarChoice } from '../shared/calendarChoice'

/** The helper may wait for the user to answer the permission dialog. */
const HELPER_TIMEOUT_MS = 100_000
/** Listing the calendars never waits for a dialog: a few seconds are plenty. */
const LIST_TIMEOUT_MS = 10_000

/**
 * Where the helper that reads the Calendar is: in the app's resources, or built from `native/`.
 *
 * @returns its path, or null when it is not there (Windows, or not built)
 */
function calendarHelperPath(): string | null {
  return nativeHelperPath('calendar-helper')
}

/**
 * Reads the events between two days counted from today, through the helper.
 * ! The permission belongs to Fioca.app, which starts the helper: the first call shows the macOS dialog.
 *
 * @param first - first day, counted from today
 * @param last - last day
 * @param signal - Stop ends the helper
 * @returns the events, or the reason they could not be read
 */
export function readCalendar(first: number, last: number, signal: AbortSignal): Promise<CalendarReading | 'no-helper'> {
  const helper = calendarHelperPath()
  if (!helper) return Promise.resolve('no-helper')
  return new Promise((resolve) => {
    const child = execFile(
      helper,
      ['events', String(first), String(last)],
      { timeout: HELPER_TIMEOUT_MS, maxBuffer: 2_000_000, signal },
      (error, stdout) => {
        if (error && !stdout) {
          resolve({ error: 'internal' })
          return
        }
        resolve(parseCalendarReading(stdout))
      }
    )
    child.stdin?.end()
  })
}

/**
 * Reads the reminders still to do in the Reminders app, through the helper. Reads only.
 * ! The Reminders permission belongs to Fioca.app: the first call shows the macOS dialog.
 *
 * @param filter - today (or late), only the late ones, or the next 7 days
 * @param signal - Stop ends the helper
 * @returns the reminders, or the reason they could not be read
 */
export function readReminders(filter: RemindersFilter, signal: AbortSignal): Promise<RemindersReading | 'no-helper'> {
  const helper = calendarHelperPath()
  if (!helper) return Promise.resolve('no-helper')
  return new Promise((resolve) => {
    const child = execFile(
      helper,
      ['reminders', filter],
      { timeout: HELPER_TIMEOUT_MS, maxBuffer: 2_000_000, signal },
      (error, stdout) => resolve(error && !stdout ? { error: 'internal' } : parseRemindersReading(stdout))
    )
    child.stdin?.end()
  })
}

/**
 * The calendars, or the reminder lists, one can add to on this Mac. Never asks for the permission:
 * without it, or anywhere else, the list is empty and the card keeps the default.
 *
 * @param kind - `event` for the Calendar, `reminder` for Reminders
 * @param signal - Stop ends the helper
 * @returns the calendars, the default first
 */
export function listCalendars(kind: 'event' | 'reminder', signal: AbortSignal): Promise<CalendarChoice[]> {
  const helper = process.platform === 'darwin' ? calendarHelperPath() : null
  if (!helper) return Promise.resolve([])
  return new Promise((resolve) => {
    const child = execFile(
      helper,
      ['calendars', kind],
      { timeout: LIST_TIMEOUT_MS, maxBuffer: 200_000, signal },
      (error, stdout) => resolve(error && !stdout ? [] : parseCalendarList(stdout))
    )
    child.stdin?.end()
  })
}

/**
 * Adds one event the user confirmed. On a Mac it goes into the Calendar, or into Reminders when
 * `event.reminder` is set, through the helper. Elsewhere it opens a file, and a reminder is refused.
 * ! Called only from the click on a card or on a deadline of the week sheet (`writeEvent`): the model never reaches it.
 *
 * @param event - the proposal the user confirmed
 * @param signal - Stop ends the helper
 * @returns the calendar it went into, or the reason it was not added
 */
export function createCalendarEvent(event: EventProposal, signal: AbortSignal): Promise<CreationResult | 'no-helper'> {
  // A computer without the Apple Calendar opens a file. Reminders stay on the Mac.
  if (process.platform !== 'darwin') return event.reminder ? Promise.resolve('no-helper') : openEventFile(event)
  const helper = calendarHelperPath()
  if (!helper) return Promise.resolve('no-helper')
  // A reminder goes to the Reminders app: its own command, its own permission.
  const chosen = event.calendarId ? [event.calendarId] : []
  const args = event.reminder
    ? ['remind', event.title, event.start, event.allDay ? '1' : '0', event.notes ?? '', event.repeat ?? '', ...chosen]
    : [
        'create',
        event.title,
        event.start,
        event.end,
        event.allDay ? '1' : '0',
        event.location ?? '',
        event.notes ?? '',
        event.repeat ?? '',
        // * Only when there is one: a helper built before alerts existed knows only nine arguments.
        // A chosen calendar comes after the alert, which is then 0 when there is none.
        ...(alertMinutes(event) || chosen.length ? [String(alertMinutes(event) ?? 0)] : []),
        ...chosen
      ]
  return new Promise((resolve) => {
    const child = execFile(helper, args, { timeout: HELPER_TIMEOUT_MS, maxBuffer: 100_000, signal }, (error, stdout) =>
      resolve(error && !stdout ? { error: 'internal' } : parseCreation(stdout))
    )
    child.stdin?.end()
  })
}

/** The last look at the permission. A full check starts a new one. */
let cachedAccess: Promise<AccessReport | null> | null = null

/**
 * The Calendar and Reminders permission, without asking for it.
 * Kept until a full check: the checklist looks often, and starting the helper each time is wasted.
 *
 * @param recheck - look again instead of using the last answer
 * @returns the two permissions, or null when this is not a Mac or the helper cannot say
 */
export function calendarAccess(recheck = false): Promise<AccessReport | null> {
  if (process.platform !== 'darwin') return Promise.resolve(null)
  if (recheck) cachedAccess = null
  cachedAccess ??= queryAccess()
  return cachedAccess
}

/**
 * Runs `status` on the helper. A missing or old helper comes back as null, not as a failure.
 *
 * @returns the report, or null
 */
function queryAccess(): Promise<AccessReport | null> {
  const helper = calendarHelperPath()
  if (!helper) return Promise.resolve(null)
  return new Promise((resolve) => {
    execFile(helper, ['status'], { timeout: 5_000, maxBuffer: 10_000 }, (_error, stdout) => {
      try {
        resolve(accessReport(JSON.parse(String(stdout || ''))))
      } catch {
        resolve(null)
      }
    })
  })
}
