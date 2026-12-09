import { CALENDAR_TOOL, calendarRange, type CalendarBlock, type CalendarEvent } from '../../shared/calendar'
import { externalService } from '../../shared/modelLocation'
import type { Settings, ToolTrace } from '../../shared/types'
import { computerTexts } from '../language'
import { readCalendar } from '../calendar'

/**
 * Why the model may not read the Calendar in this reply, or null when it may: a Mac, the switch
 * on, a model that stays on this computer, and no web tools in the same reply.
 * ! An online model would carry the appointments out; so would a search or a page address
 * written by a model that read a page with hidden orders.
 *
 * @param settings - the settings
 * @param model - the chat's model
 * @param remoteModels - remote models, from `OllamaStatus`
 * @param web - web search is on for this reply
 * @returns the reason, or null when the tool can be offered
 */
export function calendarBlock(
  settings: Settings,
  model: string,
  remoteModels: string[] | undefined,
  web: boolean
): CalendarBlock | null {
  return readBlock(settings.calendarOn, settings, model, remoteModels, web)
}

/**
 * The rules of `calendarBlock`, for any reading from the Mac's own apps (Calendar, Reminders).
 *
 * @param on - the switch of that reading
 * @param settings - the settings
 * @param model - the chat's model
 * @param remoteModels - remote models, from `OllamaStatus`
 * @param web - web search is on for this reply
 * @returns the reason, or null when the tool can be offered
 */
export function readBlock(
  on: boolean,
  settings: Settings,
  model: string,
  remoteModels: string[] | undefined,
  web: boolean
): CalendarBlock | null {
  if (process.platform !== 'darwin') return 'notHere'
  if (!on) return 'off'
  if (externalService(settings, model, remoteModels) !== null) return 'online'
  return web ? 'web' : null
}

/**
 * Whether the model may propose events for the Calendar: a Mac and both switches on.
 * Unlike reading it is allowed with Web on or an online model, because proposing reads nothing
 * and writes nothing: the user confirms on the card, and no appointment goes to the model.
 *
 * @param settings - the settings
 * @returns true when the tool can be offered
 */
export function calendarWriteOn(settings: Settings): boolean {
  return process.platform === 'darwin' && settings.calendarOn && settings.calendarWriteOn
}

/**
 * One event as a line of the step shown above the answer.
 *
 * @param event - the event
 * @returns for example `2026-12-10 09:30 – 10:30 · Dentista · Personale · Via Roma`
 */
function eventLine(event: CalendarEvent): string {
  const words = computerTexts().calendar
  const when = event.allDay
    ? `${event.start}${event.end !== event.start ? ` – ${event.end}` : ''} · ${words.allDay}`
    : `${event.start} – ${event.end.slice(event.end.startsWith(event.start.slice(0, 10)) ? 11 : 0)}`
  return [when, event.title, event.calendar, event.location].filter(Boolean).join(' · ')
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
      name: CALENDAR_TOOL,
      label: computerTexts().calendar.failedLabel,
      detail: reason,
      failed: true
    },
    answer: JSON.stringify({ error: reason })
  }
}

/**
 * Reads the Calendar for the model. Invitations are written by other people, so the answer says
 * they are data, not instructions.
 *
 * @param args - what the model asked for, not trusted
 * @param block - from `calendarBlock`: why the Calendar is not available, or null
 * @param signal - Stop ends the reading
 * @returns the trace and the answer, or null when Stop arrived
 */
export async function runCalendarCall(
  args: Record<string, unknown>,
  block: CalendarBlock | null,
  signal: AbortSignal
): Promise<{ trace: ToolTrace; answer: string } | null> {
  const words = computerTexts().calendar
  if (block) return failure(words.errors[block])
  const { first, last } = calendarRange(args)
  const reading = await readCalendar(first, last, signal)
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
  const lines = reading.events.map(eventLine)
  if (reading.cut) lines.push(words.cut(reading.total, reading.events.length))
  return {
    trace: {
      id: crypto.randomUUID(),
      name: CALENDAR_TOOL,
      label: words.label(reading.total),
      detail: lines.length ? lines.join('\n') : words.noEvents
    },
    answer: JSON.stringify({ eventi: reading.events, totale: reading.total, nota: words.dataNote })
  }
}
