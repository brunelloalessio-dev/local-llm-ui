/**
 * An event card with more than one event: «metti dentista e palestra». The first event stays in
 * `calendarEvent`, the others are in `moreEvents`; the card adds the ticked ones together.
 */
import { EVENT_PICK_TEXT_MAX, EVENTS_PER_CARD_MAX, MONTH_CLOSE_ROWS_MAX } from './limits'
import { repeatOf, type EventOnMessage, type Repeat } from './calendarEvent'
import type { UiMessage } from './messageTypes'

/**
 * One event ticked on the card: the repetition chosen on its row (null for once) and, when it was moved by
 * hand, its new moment as `momentText` writes it.
 */
export type EventPick = { index: number; repeat: Repeat | null; when?: string }

/**
 * All the events of a message's card, in order.
 *
 * @param message - the answer
 * @returns the first event and the others; empty when there is no card
 */
export function eventsOf(message: Pick<UiMessage, 'calendarEvent' | 'moreEvents'>): EventOnMessage[] {
  return message.calendarEvent ? [message.calendarEvent, ...(message.moreEvents ?? [])] : []
}

/**
 * Puts the events back on a message, the first one where pages older than the list look for it.
 *
 * @param message - the answer, changed in place
 * @param events - the events, at least one
 */
export function setEvents(message: UiMessage, events: EventOnMessage[]): void {
  const [first, ...more] = events
  message.calendarEvent = first
  if (more.length) message.moreEvents = more
  else delete message.moreEvents
}

/**
 * Whether one more proposal can join the card of this answer: same kind as the first, and room left.
 *
 * @param message - the answer being written
 * @param reminder - true for a reminder, false for an event
 * @returns `new` for the first card, `joins` to add it to the list, or why not
 */
export function joinCard(
  message: Pick<UiMessage, 'calendarEvent' | 'moreEvents'>,
  reminder: boolean
): 'new' | 'joins' | 'other-kind' | 'full' {
  const events = eventsOf(message)
  if (!events.length) return 'new'
  if ((events[0].proposal.reminder === true) !== reminder) return 'other-kind'
  return events.length >= EVENTS_PER_CARD_MAX ? 'full' : 'joins'
}

/**
 * Writes the ticked events for the request: `index:repeat`, or `index:repeat:moment`, separated by commas.
 *
 * @param picks - the ticked events
 * @returns the text sent with «Add»
 * @example eventPicksText([{ index: 0, repeat: null }, { index: 2, repeat: 'weekly' }]) // '0:none,2:weekly'
 */
export function eventPicksText(picks: EventPick[]): string {
  return picks.map(({ index, repeat, when }) => `${index}:${repeat ?? 'none'}${when ? `:${when}` : ''}`).join(',')
}

/**
 * Reads the ticked events of a request, which is not trusted: unknown places and repeated ones are left out.
 *
 * @param value - what the request says
 * @param count - how many events the card has
 * @returns the picks in order, or undefined when the request sent none (a page older than the list)
 * @example eventPicksFrom('0:none,1:weekly', 2) // [{ index: 0, repeat: null }, { index: 1, repeat: 'weekly' }]
 */
export function eventPicksFrom(value: unknown, count: number): EventPick[] | undefined {
  if (typeof value !== 'string') return undefined
  const picks: EventPick[] = []
  // A card of the model holds a few events, the month-end one as many as its table has rows.
  const most = Math.max(EVENTS_PER_CARD_MAX, MONTH_CLOSE_ROWS_MAX)
  // Each part is a few characters: a longer text is not a list of ticks.
  for (const part of value
    .slice(0, EVENT_PICK_TEXT_MAX * most)
    .split(',')
    .slice(0, most)) {
    const [place, repeat, when] = part.split(':')
    // ! Digits only: `Number('')` is 0, and an empty list would add the first event.
    if (!/^\d{1,2}$/.test(place)) continue
    const index = Number(place)
    if (index >= count) continue
    if (picks.some((pick) => pick.index === index)) continue
    // The moment is checked where it is used: a wrong one must stop the writing, not be left out.
    picks.push({ index, repeat: repeatOf(repeat) ?? null, ...(when ? { when } : {}) })
  }
  return picks
}
