import {
  alertsFor,
  type CardKind,
  type Alert,
  type EventOnMessage,
  type EventProposal,
  type Repeat
} from '../shared/calendarEvent'
import { eventPicksFrom, eventsOf, setEvents } from '../shared/eventList'
import { movedByText } from '../shared/eventMoment'
import { pickedCalendar } from '../shared/calendarChoice'
import { computerTexts } from './language'
import { createCalendarEvent } from './calendar'
import { calendarWriteOn } from './reply/calendarCall'
import { getConversation, getSettings, saveConversation } from './store'

/** Events being written right now, by message: a second click on the same card waits for the first. */
const writing = new Set<string>()

/** What was chosen on the card: the common menus, and the ticked events of a card with more than one. */
type Picked = {
  /** The repetition of a card with one event: `null` for none, undefined to keep the proposed one. */
  repeat?: Repeat | null
  /** The alert, for every event of the card: `null` for none, undefined to keep the proposed one. */
  alert?: Alert | null
  /** The calendar or list, for every event; it counts only if the card offered it. */
  calendarId?: unknown
  /** The ticked events of a list card, as `eventPicksText` writes them; missing on a card with one. */
  events?: unknown
  /** Reminders or Calendar, on a card that offers both; undefined keeps the proposed kind. */
  kind?: CardKind
}

/**
 * Applies the answer to the card of proposed events: adds the ticked ones to the Calendar, or drops them all.
 *
 * ! It writes to the Calendar only on a click on the card. The model's call never gets here: it only draws the
 * card. The other click that writes is «Add» on a deadline of the week sheet (`deadlinesWindow.ts`).
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the card
 * @param choice - `aggiungi` writes the ticked events and drops the others, `no` drops them all
 * @param locked - true when this device may not change things (a phone without the code)
 * @param lockedMessage - what to tell, if so
 * @param picked - what was chosen on the card
 * @returns whether it went well, and why not
 */
export async function decideEvent(
  conversationId: string,
  messageId: string,
  choice: 'aggiungi' | 'no',
  locked: boolean,
  lockedMessage: string,
  picked: Picked = {}
): Promise<{ ok: boolean; errore?: string }> {
  const words = computerTexts().calendar.event
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  const events = message ? eventsOf(message) : []
  if (!conversation || !message || !events.length) return { ok: false, errore: words.gone }
  // Answered already, maybe from another screen: nothing to write twice.
  if (!events.some((event) => event.state === 'proposed')) return { ok: true }
  // A card with one event, or a page older than the list, sends no ticks: the first event, with its menu.
  const ticks: { index: number; repeat?: Repeat | null; when?: string }[] = eventPicksFrom(
    picked.events,
    events.length
  ) ?? [{ index: 0, repeat: picked.repeat }]
  const cards = picked.kind && events[0].other ? events.map((event) => asKind(event, picked.kind!)) : events
  const first = offeredBy(events[0], picked.kind)
  if (choice === 'no') return save(conversationId, messageId, [], true)
  const chosen: { index: number; proposal: EventProposal }[] = []
  for (const { index, repeat, when } of ticks) {
    if (events[index].state !== 'proposed') continue
    const proposal = when ? movedByText(cards[index].proposal, when) : cards[index].proposal
    // ! A day that cannot be read stops everything: writing the proposed one would be the wrong day.
    if (!proposal) return { ok: false, errore: words.when.wrong }
    chosen.push({ index, proposal: finalProposal({ ...cards[index], proposal }, first, repeat, picked) })
  }
  // ! «Add» with nothing ticked (a wrong request) writes nothing and drops nothing: the card stays.
  if (!chosen.length) return { ok: true }
  if (locked) return { ok: false, errore: lockedMessage }
  if (!calendarWriteOn(getSettings())) return { ok: false, errore: words.off }
  if (writing.has(messageId)) return { ok: true }
  writing.add(messageId)
  const added: typeof chosen = []
  try {
    for (const item of chosen) {
      const problem = await writeEvent(item.proposal)
      // ! What is already in the Calendar is marked, so «Add» again never writes it twice.
      if (problem) return { ...save(conversationId, messageId, added, false), ok: false, errore: problem }
      added.push(item)
    }
  } finally {
    writing.delete(messageId)
  }
  return save(conversationId, messageId, added, true)
}

/**
 * The event turned into the kind picked on the card. A day of the month-end card is all day either way.
 *
 * @param event - the event on the card
 * @param kind - Reminders or Calendar
 * @returns the event with its proposal of that kind
 */
function asKind(event: EventOnMessage, kind: CardKind): EventOnMessage {
  const { reminder: _was, alert, ...proposal } = event.proposal
  if (kind === 'reminder') return { ...event, proposal: { ...proposal, reminder: true } }
  return { ...event, proposal: { ...proposal, ...(alert ? { alert } : {}) } }
}

/**
 * The first event with the calendars of the kind picked: an id is taken only from that list.
 *
 * @param first - the first event of the card
 * @param kind - the kind picked, if any
 * @returns the event whose `calendars` are the ones on screen
 */
function offeredBy(first: EventOnMessage, kind: CardKind | undefined): EventOnMessage {
  const proposed: CardKind = first.proposal.reminder ? 'reminder' : 'event'
  return !kind || !first.other || kind === proposed ? first : { ...first, calendars: first.other.calendars }
}

/**
 * The event as it will be written: its own repetition, and the alert and calendar common to the card.
 *
 * @param event - the event on the card
 * @param first - the first event, which holds the calendars offered
 * @param repeat - the repetition chosen on its row: `null` for none, undefined to keep the proposed one
 * @param picked - the common menus
 * @returns the proposal to write
 */
function finalProposal(
  event: EventOnMessage,
  first: EventOnMessage,
  repeat: Repeat | null | undefined,
  picked: Picked
): EventProposal {
  const { alert } = picked
  const repeated = repeat === undefined ? event.proposal : { ...event.proposal, repeat: repeat ?? undefined }
  // ! The alert is common to the card: one an all-day event cannot have («15 minutes before») leaves it as proposed.
  const fits = alert === undefined || alert === null || alertsFor(repeated.allDay).includes(alert)
  const warned =
    !fits || alert === undefined || repeated.reminder ? repeated : { ...repeated, alert: alert ?? undefined }
  const calendar = pickedCalendar(picked.calendarId, first.calendars)
  return calendar ? { ...warned, calendarId: calendar.id, calendarTitle: calendar.title } : warned
}

/**
 * Writes one event, or one reminder.
 *
 * @param proposal - what to write
 * @returns why it failed, or empty if it went well
 */
export async function writeEvent(proposal: EventProposal): Promise<string> {
  const words = computerTexts().calendar
  const result = await createCalendarEvent(proposal, new AbortController().signal)
  const reminder = proposal.reminder === true
  if (result === 'no-helper') return reminder ? words.event.reminder.noHelper : words.event.noHelper
  if (!('error' in result)) return ''
  if (!reminder && process.platform !== 'darwin') return words.event.fileFailed
  const key = eventError(result.error)
  return reminder ? words.event.reminder[key] : words.errors[key]
}

/**
 * Marks the events on the card. The chat may have changed while the Calendar answered: it is read again.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the card
 * @param added - the events written, with what was written
 * @param closeRest - true to drop every other event still proposed; false leaves them to decide again
 * @returns success, for the caller to pass on
 */
function save(
  conversationId: string,
  messageId: string,
  added: { index: number; proposal: EventProposal }[],
  closeRest: boolean
): { ok: boolean } {
  const fresh = getConversation(conversationId)
  const target = fresh?.messages.find((item) => item.id === messageId)
  if (!fresh || !target) return { ok: true }
  const events = eventsOf(target).map((event, index): EventOnMessage => {
    const done = added.find((item) => item.index === index)
    if (done) return { ...event, proposal: done.proposal, state: 'added' }
    return closeRest && event.state === 'proposed' ? { ...event, state: 'dropped' } : event
  })
  if (!events.length) return { ok: true }
  // ! The first event tells the card its kind: written as the other one, its lists swap with it.
  const [first] = events
  if (first.other && first.proposal.reminder !== target.calendarEvent?.proposal.reminder)
    events[0] = { ...first, calendars: first.other.calendars, other: { calendars: first.calendars } }
  setEvents(target, events)
  saveConversation(fresh)
  return { ok: true }
}

/**
 * Which of the Calendar's sentences fits a helper error.
 *
 * @param error - the helper's reason
 * @returns the key in the Calendar's `errors`
 */
function eventError(error: string): 'denied' | 'restricted' | 'timeout' | 'failed' {
  return error === 'denied' || error === 'restricted' || error === 'timeout' ? error : 'failed'
}
