import type { CalendarBlock } from '../../shared/calendar'
import { REMINDERS_TOOL, remindersFilter, type ReminderItem } from '../../shared/reminders'
import type { Settings, ToolTrace } from '../../shared/types'
import { computerTexts } from '../language'
import { readReminders } from '../calendar'
import { readBlock } from './calendarCall'

/**
 * Why the model may not read the Reminders app in this reply, or null when it may. The same rules
 * as the Calendar: a Mac, the switch on, a model that stays here, and no web tools in the reply.
 *
 * @param settings - the settings
 * @param model - the chat's model
 * @param remoteModels - remote models, from `OllamaStatus`
 * @param web - web search is on for this reply
 * @returns the reason, or null when the tool can be offered
 */
export function remindersBlock(
  settings: Settings,
  model: string,
  remoteModels: string[] | undefined,
  web: boolean
): CalendarBlock | null {
  return readBlock(settings.remindersOn, settings, model, remoteModels, web)
}

/**
 * One reminder as a line of the step shown above the answer.
 *
 * @param item - the reminder
 * @returns for example `2026-12-10 15:00 · Chiamare Marco · Lista predefinita`
 */
function itemLine(item: ReminderItem): string {
  const words = computerTexts().reminders
  return [item.due || words.noDue, item.late ? words.late : '', item.title, item.list].filter(Boolean).join(' · ')
}

/**
 * A step that did not work, for the screen and for the model.
 *
 * @param reason - the sentence for the user
 * @returns the trace and the answer the model reads
 */
function failure(reason: string): { trace: ToolTrace; answer: string } {
  return {
    trace: {
      id: crypto.randomUUID(),
      name: REMINDERS_TOOL,
      label: computerTexts().reminders.failedLabel,
      detail: reason,
      failed: true
    },
    answer: JSON.stringify({ error: reason })
  }
}

/**
 * Reads the reminders still to do, for the model. Reads only. Titles can be written by other
 * people (shared lists), so the answer says they are data, not instructions.
 *
 * @param args - what the model asked for, not trusted
 * @param block - from `remindersBlock`: why the Reminders app is not available, or null
 * @param signal - Stop ends the reading
 * @returns the trace and the answer, or null when Stop arrived
 */
export async function runRemindersCall(
  args: Record<string, unknown>,
  block: CalendarBlock | null,
  signal: AbortSignal
): Promise<{ trace: ToolTrace; answer: string } | null> {
  const words = computerTexts().reminders
  // `noUrl` belongs to the private calendar address, never to the Reminders app.
  if (block) return failure(words.errors[block === 'noUrl' ? 'notHere' : block])
  const reading = await readReminders(remindersFilter(args), signal)
  if (signal.aborted) return null
  if (reading === 'no-helper') return failure(words.errors.noHelper)
  if ('error' in reading) {
    const reason = reading.error
    return failure(
      reason === 'denied' || reason === 'restricted' || reason === 'timeout'
        ? words.errors[reason]
        : words.errors.failed
    )
  }
  const lines = reading.items.map(itemLine)
  if (reading.cut) lines.push(words.cut(reading.total, reading.items.length))
  return {
    trace: {
      id: crypto.randomUUID(),
      name: REMINDERS_TOOL,
      label: words.label(reading.total),
      detail: lines.length ? lines.join('\n') : words.noItems
    },
    answer: JSON.stringify({ promemoria: reading.items, totale: reading.total, nota: words.dataNote })
  }
}
