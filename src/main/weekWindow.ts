/**
 * The week sheet asks here, and only from the computer's window.
 * ! Not in `operations.ts`: events and reminders do not travel to the phone.
 * A test copy does not call the helper, so it never touches the real Calendar.
 */
import { ipcMain } from 'electron'
import type { CalendarEvent } from '../shared/calendar'
import type { ReminderItem } from '../shared/reminders'
import { weekItems, weekSpan, type WeekAnswer } from '../shared/week'
import { readBirthdays } from './birthdays'
import { readCalendar, readReminders } from './calendar'
import { isTestCopy } from './paths'
import { getSettings } from './store'

/**
 * Whether a reading was refused, failed, or stopped at the cap.
 * A permission refusal is not a failure: the sheet names it on its own.
 *
 * @param error - the helper's reason, or null when the rows arrived
 * @param cut - true when the helper kept only the nearest rows
 * @returns the three flags
 */
function readingFlags(error: string | null, cut: boolean): { denied: boolean; failed: boolean; cut: boolean } {
  if (!error) return { denied: false, failed: false, cut }
  const denied = error === 'denied' || error === 'restricted'
  return { denied, failed: !denied, cut: false }
}

/**
 * Events, reminders and birthdays from Monday to Sunday. Reads only: nothing is created or changed.
 *
 * ! The Contacts are opened only for the sheet of the week: a new chat reads the week too, at every start.
 *
 * @param withBirthdays - whether to read the birthdays
 * @returns the week, or `here: false` away from the Mac
 */
async function readWeek(withBirthdays: boolean): Promise<WeekAnswer> {
  const now = new Date()
  const span = weekSpan(now)
  const empty = { here: true, off: false, denied: false, failed: false, cut: false, keys: span.keys, items: [] }
  if (process.platform !== 'darwin') return { ...empty, here: false }
  // A copy of the app must not ask the real Calendar for permission or for its events.
  const settings = isTestCopy() ? { ...getSettings(), calendarOn: false, remindersOn: false } : getSettings()
  if (!settings.calendarOn && !settings.remindersOn && !settings.birthdaysOn)
    return isTestCopy() ? empty : { ...empty, off: true }
  const signal = new AbortController().signal
  let denied = false
  let failed = false
  let cut = false
  let events: CalendarEvent[] = []
  let reminders: ReminderItem[] = []
  if (settings.calendarOn) {
    const reading = await readCalendar(span.first, span.last, signal)
    if (reading === 'no-helper') return { ...empty, here: false }
    const flags = readingFlags('error' in reading ? reading.error : null, 'error' in reading ? false : reading.cut)
    denied = flags.denied
    failed = flags.failed
    cut = flags.cut
    if (!('error' in reading)) events = reading.events
  }
  if (settings.remindersOn) {
    const reading = await readReminders('week', signal)
    if (reading !== 'no-helper') {
      const flags = readingFlags('error' in reading ? reading.error : null, 'error' in reading ? false : reading.cut)
      denied = denied || flags.denied
      failed = failed || flags.failed
      cut = cut || flags.cut
      if (!('error' in reading)) reminders = reading.items
    }
  }
  const birthdays = withBirthdays ? await readBirthdays(span.keys) : { state: 'off', items: [] }
  return {
    here: true,
    off: false,
    denied: denied || birthdays.state === 'denied',
    failed: failed || birthdays.state === 'failed',
    cut,
    ...(birthdays.state === 'cut' && { manyBirthdays: true as const }),
    keys: span.keys,
    items: weekItems(now, events, reminders, birthdays.items)
  }
}

ipcMain.handle('week:read', (_event, withBirthdays: unknown) => readWeek(withBirthdays === true))
