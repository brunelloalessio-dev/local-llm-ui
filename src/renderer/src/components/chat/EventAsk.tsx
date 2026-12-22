import { useState } from 'react'
import { CalendarPlus, ListTodo } from 'lucide-react'
import type { EventOnMessage } from '../../../../shared/calendarEvent'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useChatCommands } from './conversation'
import { EventMenus } from './EventMenus'
import { OverlapLine } from './OverlapLine'
import { useEventPicks } from './useEventPicks'
import { EventSummary } from './EventSummary'

/**
 * An event, or reminder, still to answer: what it is, the menus to change it (day and time, repetition, alert,
 * calendar), «Add» and «Not now». Nothing is written until «Add» is pressed.
 *
 * @param props.message the answer carrying the proposal
 * @param props.card the proposal
 * @returns the card
 */
export function EventAsk({ message, card }: { message: UiMessage; card: EventOnMessage }) {
  const words = useLanguage().testi.calendar.event
  const { onEvent } = useChatCommands()
  const [problem, setProblem] = useState('')
  const [waiting, setWaiting] = useState(false)
  const picks = useEventPicks(card)
  const { shown } = picks
  const reminder = card.proposal.reminder === true
  const file = card.proposal.opensFile === true && !reminder

  /**
   * Sends the choice and shows why it did not work.
   *
   * @param choice what the user pressed
   */
  async function choose(choice: 'aggiungi' | 'no') {
    setWaiting(true)
    const { repeat, alert, calendarId, events } = picks
    setProblem(
      await onEvent(message.id, choice, {
        repeat,
        alert: reminder ? undefined : String(alert),
        calendarId: card.calendars ? calendarId : undefined,
        events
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
      <EventSummary card={shown} />
      <OverlapLine overlaps={shown.overlaps} />
      {card.proposal.notes && (
        <p className="mt-2 max-h-24 overflow-y-auto whitespace-pre-wrap text-xs text-white/70">{card.proposal.notes}</p>
      )}
      <EventMenus card={shown} picks={picks} />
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
