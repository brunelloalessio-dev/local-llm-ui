/**
 * The runs an automation never made because the computer was off or asleep at their time, and for the hours in which
 * they are still made up for. They are only written down: starting one late is up to the person.
 */
import type { Automation } from './automations'
import { atTime, isPastCatchUp, VALID_TIME } from './digest'
import { AUTOMATION_MISSED_MAX } from './limits'
import { runsOn } from './monthDay'

/** How many days back are looked at: enough for a monthly one. */
const DAYS_BACK = 62

/**
 * The missed appointments not written down yet.
 *
 * @param automation - the automation as the schedule sees it, so held back during a pause
 * @param now - the current time
 * @returns their times in milliseconds, oldest first, at most the last `AUTOMATION_MISSED_MAX`
 */
export function missedRuns(automation: Automation, now: Date): number[] {
  const { attiva: active, ora: time, giorni: days, dal: since, esito: outcome, monthDay, log } = automation
  // One that starts before an event has no time of its own to miss.
  if (!active || automation.beforeEvent || !VALID_TIME.test(time)) return []
  // Everything up to the last thing known is settled, whatever became of it.
  const known = Math.max(outcome?.quando ?? 0, log?.at(-1)?.at ?? 0)
  const missed: number[] = []
  for (let back = 0; back <= DAYS_BACK && missed.length < AUTOMATION_MISSED_MAX; back += 1) {
    const day = new Date(now)
    // One calendar day, not 24 hours: with daylight saving they differ.
    day.setDate(day.getDate() - back)
    const scheduled = atTime(day, time)
    if (scheduled.getTime() <= known || scheduled.getTime() + 60_000 <= since) break
    if (isPastCatchUp(scheduled, now) && runsOn(scheduled, days, monthDay)) missed.unshift(scheduled.getTime())
  }
  return missed
}
