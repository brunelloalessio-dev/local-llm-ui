// A made-up Calendar for the trials: a small program in place of the helper of the Mac.
// ! The real Calendar and Reminders are never opened, and macOS is never asked for the permission.
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { ElectronApplication, Page } from '@playwright/test'

/** An appointment already in the made-up Calendar. */
export type Appointment = { title: string; start: string; end: string }

/**
 * Puts the made-up Calendar in place, then turns the switches on.
 *
 * @param app the running app
 * @param window its window
 * @param events what is already in the Calendar
 * @returns what was added so far, one list of arguments for each time
 */
export async function fakeCalendar(app: ElectronApplication, window: Page, events: Appointment[] = []) {
  const root = mkdtempSync(join(tmpdir(), 'fioca-calendar-'))
  const native = join(root, 'build', 'native')
  mkdirSync(native, { recursive: true })
  for (const name of ['python', 'resources', 'out', 'node_modules', 'package.json'])
    symlinkSync(resolve(name), join(root, name))
  const log = join(root, 'added.txt')
  const list = JSON.stringify({ events: events.map((event) => ({ ...event, allDay: false, calendar: 'Casa' })) })
  const calendars = JSON.stringify({
    calendars: [
      { id: 'casa', title: 'Casa', color: '#3366cc', default: true },
      { id: 'lavoro', title: 'Lavoro', color: '#cc6633' }
    ]
  })
  const helper = join(native, 'calendar-helper')
  writeFileSync(
    helper,
    `#!/bin/sh
case "$1" in
  events) cat <<'END'
${list}
END
  ;;
  reminders) echo '{"reminders":[]}' ;;
  calendars) echo '${calendars}' ;;
  status) echo '{"calendar":"granted","reminders":"granted"}' ;;
  *) for word in "$@"; do printf '%s\\t' "$word" >> '${log}'; done; echo >> '${log}'; echo '{"ok":true,"calendar":"Casa"}' ;;
esac
`
  )
  chmodSync(helper, 0o755)
  await app.evaluate(({ app: electron }, folder) => {
    electron.getAppPath = () => folder
  }, root)
  // ! Only now: with the switches on from the start the app would look for the real helper.
  await window.evaluate(() =>
    (globalThis as any).lume.saveSettings({ calendarOn: true, calendarWriteOn: true, remindersOn: true })
  )
  return {
    added: () =>
      existsSync(log)
        ? readFileSync(log, 'utf8')
            .trim()
            .split('\n')
            .map((line) => line.split('\t'))
        : []
  }
}
