import { isObject } from './validate'

/** How far the Mac lets Fioca use the Calendar or Reminders. */
export type AccessLevel = 'ok' | 'denied' | 'unknown'

/** The two permissions the helper reports. */
export type AccessReport = { calendar: AccessLevel; reminders: AccessLevel }

/** What the checklist knows when it asks why something does not work. */
export type WhyInput = {
  /** The model server answered. */
  serverOnline: boolean
  /** A server in the OpenAI format, rather than Ollama. */
  openai: boolean
  /** The sentence for a port that could not be opened, or empty. */
  portError: string
  /** False until the window has asked how the home network is doing. */
  networkKnown: boolean
  /** False when other devices are turned away. */
  homeOpen: boolean
  /** An address on the home network, or null. */
  homeAddress: string | null
  /** Web search has no Python. */
  pythonMissing: boolean
  /** Reading the Calendar is switched on. */
  calendarOn: boolean
  /** Reading reminders is switched on. */
  remindersOn: boolean
  /** The private calendar address. Empty when it was not set. */
  calendarUrl: string
  /** This computer is a Mac. */
  mac: boolean
  /** Null when this computer cannot say: Windows, or the helper is not there. */
  access: { calendar: AccessLevel; reminders: AccessLevel } | null
}

/** One thing that is in the way. `port` uses the sentence already in `portError`. */
export type WhyId = 'server' | 'port' | 'network' | 'python' | 'calendar' | 'reminders' | 'calendarAddress'

/**
 * Reads the helper's `status` line. Anything else is ignored, so an old helper changes nothing.
 *
 * @param value what `JSON.parse` returned
 * @returns the two permissions, or null
 */
export function accessReport(value: unknown): { calendar: AccessLevel; reminders: AccessLevel } | null {
  if (!isObject(value)) return null
  const calendar = level(value.calendar)
  const reminders = level(value.reminders)
  if (!calendar || !reminders) return null
  return { calendar, reminders }
}

/**
 * The things that stop Fioca, and only those. A switch left off on purpose is not one of them,
 * except the home network: with it closed the phone cannot get in.
 *
 * @param input the facts
 * @returns the problems, in the order they are shown
 */
export function whyNot(input: WhyInput): WhyId[] {
  const problems: WhyId[] = []
  if (!input.serverOnline) problems.push('server')
  if (input.networkKnown && input.portError.trim()) problems.push('port')
  if (input.networkKnown && (!input.homeOpen || (!input.homeAddress && !input.portError.trim())))
    problems.push('network')
  if (input.pythonMissing) problems.push('python')
  if (input.access) {
    if (input.calendarOn && input.access.calendar === 'denied') problems.push('calendar')
    if (input.remindersOn && input.access.reminders === 'denied') problems.push('reminders')
  } else if (!input.mac && input.calendarOn && !input.calendarUrl.trim()) problems.push('calendarAddress')
  return problems
}

/**
 * One permission word from the helper, or null when it is not one of the three.
 *
 * @param value the field
 * @returns the level
 */
function level(value: unknown): AccessLevel | null {
  return value === 'ok' || value === 'denied' || value === 'unknown' ? value : null
}
