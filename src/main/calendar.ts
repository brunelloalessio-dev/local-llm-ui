import { app } from 'electron'
import { execFile } from 'child_process'
import { existsSync } from 'fs'
import { join } from 'path'
import { parseCalendarReading, type CalendarReading } from '../shared/calendar'
import { openEventFile } from './calendarFile'
import { parseRemindersReading, type RemindersFilter, type RemindersReading } from '../shared/reminders'
import { parseCreation, type CreationResult, type EventProposal } from '../shared/calendarEvent'

/** The helper may wait for the user to answer the permission dialog. */
const HELPER_TIMEOUT_MS = 100_000

/**
 * Where the helper that reads the Calendar is: in the app's resources, or built from `native/`.
 *
 * @returns its path, or null when it is not there (Windows, or not built)
 */
export function calendarHelperPath(): string | null {
  if (process.platform !== 'darwin') return null
  const path = app.isPackaged
    ? join(process.resourcesPath, 'calendar-helper')
    : join(app.getAppPath(), 'build', 'native', 'calendar-helper')
  return existsSync(path) ? path : null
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
 * Adds one event the user confirmed. On a Mac it goes into the Calendar, or into Reminders when
 * `event.reminder` is set, through the helper. Elsewhere it opens a file, and a reminder is refused.
 * ! Called only from the click on a card (`decideEvent`): the model never reaches it.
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
  const args = event.reminder
    ? ['remind', event.title, event.start, event.allDay ? '1' : '0', event.notes ?? '']
    : ['create', event.title, event.start, event.end, event.allDay ? '1' : '0', event.location ?? '', event.notes ?? '']
  return new Promise((resolve) => {
    const child = execFile(helper, args, { timeout: HELPER_TIMEOUT_MS, maxBuffer: 100_000, signal }, (error, stdout) =>
      resolve(error && !stdout ? { error: 'internal' } : parseCreation(stdout))
    )
    child.stdin?.end()
  })
}
