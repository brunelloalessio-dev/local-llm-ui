// The lines an event card writes: what happened once it was answered, and the short day and time of a row.
import type { EventOnMessage, EventProposal } from '../../../../shared/calendarEvent'
import type { useLanguage } from '../../language'
import { weekdayOf } from './EventSummary'

/** The texts of the event card. */
export type EventWords = ReturnType<typeof useLanguage>['testi']['calendar']['event']

/**
 * What an answered card says: added or not, and how often it comes back and when it warns.
 *
 * @param card the proposal and what was decided
 * @param words the texts of the card
 * @param dayOfWeek the weekday of the first time, 0 is Sunday
 * @returns the line
 */
export function answeredLine(card: EventOnMessage, words: EventWords, dayOfWeek: number): string {
  const { proposal } = card
  if (card.state !== 'added') return words.dropped
  const reminder = proposal.reminder === true
  const again = proposal.repeat
  const often = again === 'weekly' ? words.repeat.weekly(words.repeat.days[dayOfWeek]) : again && words.repeat[again]
  return [
    reminder ? words.reminder.added : proposal.opensFile ? words.opened : words.added,
    proposal.calendarTitle ? words.addedTo(proposal.calendarTitle) : '',
    often ? `${often}.` : '',
    proposal.alert && !reminder ? words.alert.addedWith(words.alert[proposal.alert]) : ''
  ]
    .filter(Boolean)
    .join(' ')
}

/**
 * The day and time of an event on one short line, for a row of a card with more than one.
 *
 * @param proposal the event
 * @param words the texts of the card
 * @returns for example «gio 18 dic · 10:00–11:00», «gio 18 dic · 23:00–01:00 del giorno dopo», or «gio 18 dic · tutto il giorno»
 */
export function shortWhen(proposal: EventProposal, words: EventWords): string {
  const [, month, day] = proposal.start.slice(0, 10).split('-').map(Number)
  const date = `${words.weekdays[weekdayOf(proposal)]} ${day} ${words.months[month - 1].toLowerCase()}`
  if (proposal.allDay) return proposal.reminder ? date : `${date} · ${words.allDay}`
  // A closed row must still show that the event ends past midnight.
  const after = proposal.end.startsWith(proposal.start.slice(0, 10)) ? '' : ` ${words.when.nextDay}`
  const end = proposal.reminder ? '' : `–${proposal.end.slice(11)}${after}`
  return `${date} · ${proposal.start.slice(11)}${end}`
}
