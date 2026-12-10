import {
  CALENDAR_TOOL,
  calendarModelNote,
  calendarRange,
  type CalendarBlock,
  type CalendarEvent
} from '../../shared/calendar'
import { freeFields, freeTime } from '../../shared/freeTime'
import { feedUrl } from '../../shared/ics'
import { CALENDAR_FREE_FROM, CALENDAR_FREE_MIN_MINUTES, CALENDAR_FREE_UNTIL } from '../../shared/limits'
import { externalService } from '../../shared/modelLocation'
import type { Settings, ToolTrace } from '../../shared/types'
import { computerTexts } from '../language'
import { readCalendar } from '../calendar'
import { readCalendarFeed } from '../calendarFeed'

/**
 * Why the model may not read the Calendar in this reply, or null when it may: a Mac, the switch
 * on, a model that stays on this computer, and no web search that nobody could be asked about.
 * ! An online model would carry the appointments out; so would a search or a page address
 * written by a model that read a page with hidden orders. Where a card can ask first, see `canAsk`
 * in `modelTurn.ts`, the caller passes `web` false and the question is asked before the reading.
 *
 * @param settings - the settings
 * @param model - the chat's model
 * @param remoteModels - remote models, from `OllamaStatus`
 * @param web - web search is on and the reply cannot stop to ask
 * @returns the reason, or null when the tool can be offered
 */
export function calendarBlock(
  settings: Settings,
  model: string,
  remoteModels: string[] | undefined,
  web: boolean
): CalendarBlock | null {
  return calendarBlockFor(process.platform, settings, model, remoteModels, web)
}

/**
 * `calendarBlock` for a chosen computer, so the Windows rules can be tried on a Mac.
 * On a Mac it is the Calendar switch. Elsewhere a private address takes its place.
 *
 * @param platform - `darwin` or another
 * @param settings - the settings
 * @param model - the chat's model
 * @param remoteModels - remote models, from `OllamaStatus`
 * @param web - web search is on for this reply
 * @returns the reason, or null when the tool can be offered
 */
export function calendarBlockFor(
  platform: NodeJS.Platform,
  settings: Settings,
  model: string,
  remoteModels: string[] | undefined,
  web: boolean
): CalendarBlock | null {
  if (platform === 'darwin') return readBlock(settings.calendarOn, settings, model, remoteModels, web, platform)
  if (!feedUrl(settings.calendarUrl)) return 'noUrl'
  if (externalService(settings, model, remoteModels) !== null) return 'online'
  return web ? 'web' : null
}

/**
 * The rules of `calendarBlock`, for any reading from the Mac's own apps (Calendar, Reminders).
 *
 * @param on - the switch of that reading
 * @param settings - the settings
 * @param model - the chat's model
 * @param remoteModels - remote models, from `OllamaStatus`
 * @param web - web search is on for this reply
 * @param platform - the computer; the tests pass one, otherwise it is this computer
 * @returns the reason, or null when the tool can be offered
 */
export function readBlock(
  on: boolean,
  settings: Settings,
  model: string,
  remoteModels: string[] | undefined,
  web: boolean,
  platform = process.platform
): CalendarBlock | null {
  if (platform !== 'darwin') return 'notHere'
  if (!on) return 'off'
  if (externalService(settings, model, remoteModels) !== null) return 'online'
  return web ? 'web' : null
}

/**
 * Whether the model may propose events. On a Mac both switches are on. Elsewhere the propose
 * switch is enough, and confirming opens a file. Unlike reading it is allowed with Web on or an
 * online model, because proposing reads nothing and writes nothing.
 *
 * @param settings - the settings
 * @param platform - the computer; the tests pass one, otherwise it is this computer
 * @returns true when the tool can be offered
 */
export function calendarWriteOn(settings: Settings, platform = process.platform): boolean {
  if (platform !== 'darwin') return settings.calendarWriteOn
  return settings.calendarOn && settings.calendarWriteOn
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
 * The sentence for a reading that failed. A timeout on a Mac is the permission dialog; elsewhere
 * the private address did not answer, and that is not a Mac permission.
 *
 * @param reason - what the reading returned
 * @param errors - the sentences, in the language of this computer
 * @param platform - the computer; the tests pass one
 * @returns the sentence
 */
export function calendarReadError(
  reason: 'denied' | 'restricted' | 'timeout' | 'bad-args' | 'internal',
  errors: { denied: string; restricted: string; timeout: string; failed: string; feedTimeout: string },
  platform: NodeJS.Platform
): string {
  if (reason === 'timeout' && platform !== 'darwin') return errors.feedTimeout
  if (reason === 'denied' || reason === 'restricted' || reason === 'timeout') return errors[reason]
  return errors.failed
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
 * @param calendarUrl - the private address, used where there is no Mac Calendar
 * @returns the trace and the answer, or null when Stop arrived
 */
export async function runCalendarCall(
  args: Record<string, unknown>,
  block: CalendarBlock | null,
  signal: AbortSignal,
  calendarUrl = ''
): Promise<{ trace: ToolTrace; answer: string } | null> {
  const words = computerTexts().calendar
  if (block) return failure(words.errors[block])
  const { first, last } = calendarRange(args)
  const reading =
    process.platform === 'darwin'
      ? await readCalendar(first, last, signal)
      : await readCalendarFeed(calendarUrl, first, last, signal)
  if (signal.aborted) return null
  if (reading === 'no-helper') return failure(words.errors.noHelper)
  if ('error' in reading) {
    const reason = reading.error
    return failure(calendarReadError(reason, words.errors, process.platform))
  }
  const found = freeTime(reading.events, first, last, reading.cut)
  const lines = reading.events.map(eventLine)
  if (!found.skipped) {
    for (const day of found.days) {
      if (day.full) lines.push(words.fullDay(day.day, day.allDay.join(', ')))
      else for (const span of day.spans) lines.push(words.freeSlot(day.day, span.from, span.to))
    }
  }
  if (reading.cut) lines.push(words.cut(reading.total, reading.events.length))
  const hours = words.freeNote(`${CALENDAR_FREE_FROM}:00`, `${CALENDAR_FREE_UNTIL}:00`, CALENDAR_FREE_MIN_MINUTES)
  const note = `${calendarModelNote(reading, words.dataNote, words.cutAgain)} ${found.skipped ? words.freeSkipped : hours}`
  return {
    trace: {
      id: crypto.randomUUID(),
      name: CALENDAR_TOOL,
      label: words.label(reading.total),
      detail: lines.length ? lines.join('\n') : words.noEvents
    },
    answer: JSON.stringify({
      eventi: reading.events,
      totale: reading.total,
      nota: note,
      ...(found.skipped ? {} : { libero: freeFields(found.days) })
    })
  }
}
