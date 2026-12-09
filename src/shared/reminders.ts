import { REMINDERS_MAX_ITEMS } from './limits'
import { isObject, oneLine } from './validate'

/** The name of the tool, as the model calls it. */
export const REMINDERS_TOOL = 'leggi_promemoria'

/** Which reminders to read: due today (or late), only the late ones, or due in the next 7 days (or late). */
export type RemindersFilter = 'today' | 'late' | 'week'

/** One reminder still to do, as the Reminders app gives it to the model. */
export type ReminderItem = {
  title: string
  /** `yyyy-MM-dd HH:mm`, or `yyyy-MM-dd` when it has no time. */
  due: string
  list: string
  /** Its day is before today. */
  late: boolean
}

/** What a reading of the Reminders app returns: the reminders, or the reason it could not. */
export type RemindersReading =
  | { items: ReminderItem[]; total: number; cut: boolean }
  | { error: 'denied' | 'restricted' | 'timeout' | 'bad-args' | 'internal' }

/**
 * Turns what the model asked for into a filter. A missing or odd value means today.
 *
 * @param args - the tool arguments, not trusted
 * @returns the filter
 * @example remindersFilter({ quando: 'in_ritardo' }) // 'late'
 */
export function remindersFilter(args: Record<string, unknown>): RemindersFilter {
  const word = oneLine(args.quando, 20).toLowerCase()
  if (word === 'in_ritardo' || word === 'late') return 'late'
  if (word === 'settimana' || word === 'week') return 'week'
  return 'today'
}

/**
 * One reminder from the helper, checked field by field: its text goes to the model and the screen.
 *
 * @param value - one element of `items`
 * @returns the reminder, or null when it is not one
 */
function validItem(value: unknown): ReminderItem | null {
  if (!isObject(value)) return null
  const title = oneLine(value.title, 160)
  if (!title) return null
  return { title, due: oneLine(value.due, 16), list: oneLine(value.list, 160), late: value.late === true }
}

/**
 * Reads the helper's output. Anything that is not the expected shape becomes `internal`.
 *
 * @param text - the helper's stdout
 * @returns the reading
 */
export function parseRemindersReading(text: string): RemindersReading {
  try {
    const value: unknown = JSON.parse(text.trim().split('\n').pop() ?? '')
    if (isObject(value)) {
      if (Array.isArray(value.items)) {
        const items = value.items
          .slice(0, REMINDERS_MAX_ITEMS)
          .map(validItem)
          .filter((item): item is ReminderItem => item !== null)
        return { items, total: Math.max(items.length, Math.round(Number(value.total)) || 0), cut: value.cut === true }
      }
      const error = value.error
      if (error === 'denied' || error === 'restricted' || error === 'timeout' || error === 'bad-args') return { error }
    }
  } catch {
    /* falls through */
  }
  return { error: 'internal' }
}

/**
 * Whether a message is about the user's reminders or to-dos, in Italian or English.
 * Used by the warning above the message box; the model decides for itself in the reply.
 *
 * @param text - the draft
 * @returns true if it names reminders, to-dos or things to do
 * @example mentionsReminders('Quali promemoria ho oggi?') // true
 */
export function mentionsReminders(text: string): boolean {
  return /\b(promemoria|reminders?|to-?dos?|cose da fare)\b/i.test(text)
}
