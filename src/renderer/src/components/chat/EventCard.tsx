import { useState } from 'react'
import { CalendarPlus, ListTodo } from 'lucide-react'
import type { EventOnMessage } from '../../../../shared/calendarEvent'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useChatCommands } from './conversation'
import { EventMenus } from './EventMenus'
import { OverlapLine } from './OverlapLine'
import { useEventPicks } from './useEventPicks'
import { EventSummary, weekdayOf } from './EventSummary'

/** The texts of the event card. */
type EventWords = ReturnType<typeof useLanguage>['testi']['calendar']['event']

/**
 * What an answered card says: added or not, and how often it comes back and when it warns.
 *
 * @param card the proposal and what was decided
 * @param words the texts of the card
 * @param dayOfWeek the weekday of the first time, 0 is Sunday
 * @returns the line
 */
function answeredLine(card: EventOnMessage, words: EventWords, dayOfWeek: number): string {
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
 * The card under an answer in which the model proposed an event for the Calendar: the day big on
 * the left, title, time and place on the right. Nothing is written until «Add» is pressed;
 * once answered it becomes one line saying what happened.
 *
 * @param props.message the answer carrying the proposal
 * @returns the card, or nothing if the message has no proposal
 */
export function EventCard({ message }: { message: UiMessage }) {
  const words = useLanguage().testi.calendar.event
  const { onEvent } = useChatCommands()
  const [problem, setProblem] = useState('')
  const [waiting, setWaiting] = useState(false)
  const card = message.calendarEvent
  const picks = useEventPicks(card)
  if (!card) return null

  const reminder = card.proposal.reminder === true
  const file = card.proposal.opensFile === true && !reminder
  const dayOfWeek = weekdayOf(card.proposal)
  if (card.state !== 'proposed')
    return <p className="mt-3 text-xs text-white/70">{answeredLine(card, words, dayOfWeek)}</p>

  /**
   * Sends the choice and shows why it did not work.
   *
   * @param choice what the user pressed
   */
  async function choose(choice: 'aggiungi' | 'no') {
    setWaiting(true)
    const { repeat, alert, calendarId } = picks
    setProblem(
      await onEvent(message.id, choice, {
        repeat,
        alert: reminder ? undefined : String(alert),
        calendarId: card?.calendars ? calendarId : undefined
      })
    )
    setWaiting(false)
  }

  return (
    <div className="answer-card">
      <p className="card-head">
        {reminder ? <ListTodo size={14} aria-hidden="true" /> : <CalendarPlus size={14} aria-hidden="true" />}
        {reminder ? words.reminder.cardTitle : words.cardTitle}
      </p>
      <EventSummary card={card} />
      <OverlapLine overlaps={card.overlaps} />
      {card.proposal.notes && (
        <p className="mt-2 max-h-24 overflow-y-auto whitespace-pre-wrap text-xs text-white/70">{card.proposal.notes}</p>
      )}
      <EventMenus card={card} picks={picks} weekday={dayOfWeek} />
      {problem && <p className="mt-2 text-xs text-red-300">{problem}</p>}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={waiting}
          onClick={() => void choose('aggiungi')}
          className="btn btn-solid disabled:opacity-50"
        >
          {file ? words.openFile : words.add}
        </button>
        <button
          type="button"
          disabled={waiting}
          onClick={() => void choose('no')}
          className="btn btn-ghost disabled:opacity-50"
        >
          {words.no}
        </button>
      </div>
    </div>
  )
}
