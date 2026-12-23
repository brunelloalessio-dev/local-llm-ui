/**
 * Reads the birthdays in the Contacts of the Mac, through `contacts-helper`: names and days, and nothing else of a card.
 *
 * ! Only when the switch is on, and only for the sheets of the window (IPC): not in `operations.ts`, so no other device
 * can ask. Nothing is kept: they are read again each time a sheet opens.
 */
import { execFile } from 'node:child_process'
import { birthdaysOn, parseBirthdays, type Birthday, type BirthdaysReading } from '../shared/birthdays'
import { nativeHelperPath } from './nativeHelper'
import { isTestCopy } from './paths'
import { getSettings } from './store'

/** The helper may wait for the person to answer the permission dialog. */
const HELPER_TIMEOUT_MS = 100_000

/** The program to run. ! A test copy never opens the real Contacts: it has a made-up one, or none. */
const helperPath = (): string | null =>
  isTestCopy() ? process.env.LUME_CONTATTI || null : nativeHelperPath('contacts-helper')

/** Runs the helper. */
function readContacts(helper: string): Promise<BirthdaysReading> {
  return new Promise((resolve) => {
    const child = execFile(
      helper,
      ['birthdays'],
      { timeout: HELPER_TIMEOUT_MS, maxBuffer: 4_000_000 },
      (error, stdout) => resolve(error && !stdout ? { error: 'internal' } : parseBirthdays(stdout))
    )
    child.stdin?.end()
  })
}

/** How a reading went: `off` when the switch is off, or away from the Mac, where there is nothing to say. */
export type BirthdaysFound = { state: 'off' | 'ok' | 'denied' | 'failed' | 'cut'; items: Birthday[] }

/**
 * The birthdays on some days.
 *
 * @param days - as `yyyy-MM-dd`
 * @returns them, and how the reading went
 */
export async function readBirthdays(days: string[]): Promise<BirthdaysFound> {
  const helper = getSettings().birthdaysOn ? helperPath() : null
  if (!helper) return { state: 'off', items: [] }
  const reading = await readContacts(helper)
  if ('error' in reading)
    return { state: reading.error === 'denied' || reading.error === 'restricted' ? 'denied' : 'failed', items: [] }
  return { state: reading.cut ? 'cut' : 'ok', items: birthdaysOn(days, reading.people) }
}
