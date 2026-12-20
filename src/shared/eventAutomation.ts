/** Automations that start shortly before an event of the Calendar: which event is next, and what is said about it. */

import type { CalendarEvent } from './calendar'
import { EVENTS_DONE_MAX } from './limits'
import type { Automation, DueRun } from './automations'

const MINUTE_MS = 60_000

/**
 * The key an event is remembered by, so that it is prepared for once.
 *
 * @param event - the event
 * @returns start and title in one line
 */
export function eventKey(event: Pick<CalendarEvent, 'start' | 'title'>): string {
  return `${event.start}|${event.title}`.slice(0, 300)
}

/**
 * The moment an event begins, from the Calendar's `yyyy-MM-dd HH:mm`.
 *
 * @param start - the text of the start
 * @returns the moment, or null for an all-day event or a text that is not a date
 */
export function eventStart(start: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(start)
  if (!match) return null
  const [year, month, day, hour, minute] = match.slice(1).map(Number)
  return new Date(year, month - 1, day, hour, minute)
}

/**
 * The automation to start now because an event is about to begin: it is switched on, starts before
 * events, and the event begins within its lead time and has not been prepared for yet.
 * An event that has already begun is not caught up: the card would come too late to matter.
 *
 * @param automations - all of them (the ones held by a pause already moved on)
 * @param events - the events of today and tomorrow from the Calendar
 * @param now - the current moment
 * @returns the nearest event with its automation, or null
 */
export function nextEventRun(automations: Automation[], events: CalendarEvent[], now: Date): DueRun | null {
  let chosen: DueRun | null = null
  for (const automation of automations) {
    const lead = automation.beforeEvent
    if (!automation.attiva || !lead) continue
    for (const event of events) {
      const start = eventStart(event.start)
      if (!start || event.allDay || start <= now) continue
      const planned = new Date(start.getTime() - lead * MINUTE_MS)
      // Created or switched on after the moment: only what is still to come counts.
      if (planned > now || start.getTime() <= automation.dal) continue
      if (automation.eventsDone?.includes(eventKey(event))) continue
      if (chosen && planned >= chosen.previsto) continue
      chosen = {
        automazione: automation,
        previsto: planned,
        event: { title: event.title, start: event.start, ...(event.location ? { location: event.location } : {}) }
      }
    }
  }
  return chosen
}

/**
 * The keys to keep after one more event, newest last.
 *
 * @param done - the keys kept so far
 * @param key - the event just prepared for
 * @returns the list, cut to the newest `EVENTS_DONE_MAX`
 */
export function withEventDone(done: string[] | undefined, key: string): string[] {
  return [...(done ?? []).filter((item) => item !== key), key].slice(-EVENTS_DONE_MAX)
}
