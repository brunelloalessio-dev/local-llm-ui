// Finds the Calendar event an automation «before an event» must start for.
// ! Reads only with the same rules as the model's own reading (`calendarBlock`): a Mac with the switch on,
// ! or the private address elsewhere, and a model that stays on this computer. The web is never on here.
import { nextEventRun } from '../shared/eventAutomation'
import type { Automation, DueRun } from '../shared/automations'
import { projectModel } from '../shared/notebooks'
import { readCalendar } from './calendar'
import { readCalendarFeed } from './calendarFeed'
import { calendarBlock } from './reply/calendarCall'
import { ollamaStatus } from './ollama'
import { getSettings } from './store'

/**
 * The next event that is about to begin for one of the automations.
 *
 * @param automations - the ones the schedule sees
 * @param now - the current moment
 * @returns the run to start, or null when none is due or the Calendar is closed or unreadable
 */
export async function upcomingEventRun(automations: Automation[], now: Date): Promise<DueRun | null> {
  if (!automations.some((item) => item.attiva && item.beforeEvent)) return null
  const settings = getSettings()
  const status = await ollamaStatus(settings)
  // The chat uses the model of its project, which may be an online one: each automation is checked on its own.
  const open = automations.filter(
    (item) => !calendarBlock(settings, projectModel(settings, item.quadernoId), status.remoti, false)
  )
  if (!open.some((item) => item.attiva && item.beforeEvent)) return null
  const controller = new AbortController()
  try {
    // Today and tomorrow: an event just after midnight is still «before» one at 23:50.
    const reading =
      process.platform === 'darwin'
        ? await readCalendar(0, 1, controller.signal)
        : await readCalendarFeed(settings.calendarUrl, 0, 1, controller.signal)
    if (reading === 'no-helper' || 'error' in reading) return null
    return nextEventRun(open, reading.events, now)
  } catch {
    return null
  }
}
