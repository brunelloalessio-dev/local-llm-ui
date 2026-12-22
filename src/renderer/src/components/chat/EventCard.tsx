import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { EventAsk } from './EventAsk'
import { answeredLine } from './eventLines'
import { weekdayOf } from './EventSummary'

/**
 * The card under an answer in which the model proposed an event for the Calendar, or a reminder. Once answered it
 * becomes one line saying what happened.
 *
 * @param props.message the answer carrying the proposal
 * @returns the card, or nothing if the message has no proposal
 */
export function EventCard({ message }: { message: UiMessage }) {
  const words = useLanguage().testi.calendar.event
  const card = message.calendarEvent
  if (!card) return null
  if (card.state === 'proposed') return <EventAsk message={message} card={card} />
  return <p className="mt-3 text-xs text-white/70">{answeredLine(card, words, weekdayOf(card.proposal))}</p>
}
