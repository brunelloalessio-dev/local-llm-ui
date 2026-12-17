// The battery of the computer and when a heavy automation should wait for the charger. Logic only.
import { DIGEST_ID, MONTH_CLOSE_ID, type Automation } from './automations'
import { CHARGER_WAIT_PERCENT } from './limits'

/** What is known of the battery: its charge and whether the charger is plugged in. */
export type Battery = { percent: number; plugged: boolean }

/**
 * Reads the output of `pmset -g batt` (Mac).
 *
 * @param text The whole output.
 * @returns the battery, or null for a computer without one (a Mac mini, an iMac)
 * @example parsePmset("Now drawing from 'Battery Power'\n -InternalBattery-0 (id=1)\t24%; discharging; 1:10 remaining")
 * // { percent: 24, plugged: false }
 */
export function parsePmset(text: string): Battery | null {
  const line = text.split('\n').find((row) => /InternalBattery/.test(row))
  const percent = line?.match(/(\d{1,3})%/)
  if (!line || !percent) return null
  const onBattery = /Battery Power/.test(text) && !/AC Power/.test(text.split('\n')[0] ?? '')
  return { percent: Math.min(100, Number(percent[1])), plugged: !onBattery }
}

/**
 * Reads the two numbers the Windows query prints: the charge and the battery status code
 * (1 discharging, 4 low and 5 critical all mean on battery; any other means the charger is in).
 *
 * @param text Output like `87 1`, empty for a PC without a battery.
 * @returns the battery, or null when there is none
 * @example parseWindowsBattery('87 1') // { percent: 87, plugged: false }
 */
export function parseWindowsBattery(text: string): Battery | null {
  const found = text.trim().match(/^(\d{1,3})\s+(\d+)$/)
  if (!found) return null
  return { percent: Math.min(100, Number(found[1])), plugged: !['1', '4', '5'].includes(found[2]) }
}

/**
 * Whether an automation is heavy: the morning digest, the month close, or one that reads a folder.
 *
 * @param automation The automation.
 * @returns true when it works the model for long
 */
export function isHeavyAutomation(automation: Automation): boolean {
  return automation.id === DIGEST_ID || automation.id === MONTH_CLOSE_ID || Boolean(automation.folder)
}

/**
 * Whether the automation must wait: only heavy ones, only with the switch on, only on battery below the limit.
 * A computer with no battery never waits.
 *
 * @param enabled The switch in Settings.
 * @param automation The automation about to run.
 * @param battery The battery, or null when there is none or it cannot be read.
 * @param limit The charge under which it waits.
 * @returns true to put it off to the next round
 * @example shouldWaitForCharger(true, digest, { percent: 12, plugged: false }) // true
 */
export function shouldWaitForCharger(
  enabled: boolean,
  automation: Automation,
  battery: Battery | null,
  limit: number = CHARGER_WAIT_PERCENT
): boolean {
  return enabled && isHeavyAutomation(automation) && battery !== null && !battery.plugged && battery.percent < limit
}
