import { app } from 'electron'
import { execFile } from 'child_process'
import { existsSync } from 'fs'
import { join } from 'path'
import { parseCalendarReading, type CalendarReading } from '../shared/calendar'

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
