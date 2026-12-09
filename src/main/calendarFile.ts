import { app, shell } from 'electron'
import { randomUUID } from 'crypto'
import { writeFileSync } from 'fs'
import { join } from 'path'
import { icsForEvent } from '../shared/ics'
import type { CreationResult, EventProposal } from '../shared/calendarEvent'

/**
 * Writes one proposed event to a file and opens it with the calendar of this computer.
 * Nothing is written into a calendar by Fioca: the person confirms again in that calendar.
 *
 * @param event - the proposal the user confirmed
 * @returns ok, or why the file could not be opened
 */
export async function openEventFile(event: EventProposal): Promise<CreationResult> {
  try {
    const path = join(app.getPath('temp'), `fioca-${randomUUID()}.ics`)
    writeFileSync(path, icsForEvent(event), 'utf8')
    const error = await shell.openPath(path)
    return error ? { error: 'internal' } : { ok: true, calendar: '' }
  } catch {
    return { error: 'internal' }
  }
}
