import { useState } from 'react'
import { CalendarPlus, ListTodo } from 'lucide-react'
import { EVENTS_PER_CARD_MAX } from '../../../../shared/limits'
import { eventPicksText, eventsOf } from '../../../../shared/eventList'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { AlertRow } from './AlertRow'
import { CalendarRow } from './CalendarRow'
import { KindRow } from './KindRow'
import { useChatCommands } from './conversation'
import { EventListRow } from './EventListRow'
import { useEventListPicks } from './useEventListPicks'

/**
 * The card under an answer that proposed more than one event, or more than one reminder: a row each,
 * all ticked, with the alert and the calendar common to all. «Add» writes the ticked ones and drops
 * the others; nothing is written before.
 *
 * @param props.message the answer carrying the events
 * @returns the card
 */
export function EventListCard({ message }: { message: UiMessage }) {
  const words = useLanguage().testi.calendar.event
  const { onEvent } = useChatCommands()
  const [problem, setProblem] = useState('')
  const [waiting, setWaiting] = useState(false)
  const events = eventsOf(message)
  const list = useEventListPicks(events)
  const first = events[0]
  if (!first) return null
  const reminder = list.kind === 'reminder'
  const either = first.other !== undefined
  const file = first.proposal.opensFile === true && !reminder
  const answered = !events.some((event) => event.state === 'proposed')
  const count = list.picks.length

  /** Sends the choice, with the ticked rows and the common menus. */
  async function choose(choice: 'aggiungi' | 'no') {
    setWaiting(true)
    setProblem(
      await onEvent(message.id, choice, {
        alert: reminder ? undefined : String(list.alert),
        calendarId: list.calendars ? list.calendarId : undefined,
        events: eventPicksText(list.picks),
        kind: either ? list.kind : undefined
      })
    )
    setWaiting(false)
  }

  return (
    <div className="answer-card">
      <p className="card-head">
        {reminder ? <ListTodo size={14} aria-hidden="true" /> : <CalendarPlus size={14} aria-hidden="true" />}
        {reminder ? words.list.reminders(events.length) : words.list.events(events.length)}
      </p>
      {/* The many rows of the month-end card scroll in their own box; a few events have room to open a calendar. */}
      <ul className={`mt-2 ${events.length > EVENTS_PER_CARD_MAX ? 'max-h-96 overflow-y-auto' : ''}`}>
        {events.map((event, index) => (
          <EventListRow key={index} event={event} index={index} list={list} />
        ))}
      </ul>
      {!answered && (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            {either && <KindRow value={list.kind} onChange={list.setKind} />}
            {!reminder && (
              <AlertRow
                value={list.alert}
                allDay={events.every((_event, index) => list.whenOf(index).proposal.allDay)}
                onChange={list.setAlert}
              />
            )}
            <CalendarRow
              card={{ ...first, calendars: list.calendars, proposal: { ...first.proposal, reminder } }}
              picks={list}
            />
          </div>
          {problem && <p className="mt-2 text-xs text-red-300">{problem}</p>}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={waiting || count === 0}
              onClick={() => void choose('aggiungi')}
              className="btn btn-solid disabled:opacity-50"
            >
              {file ? words.list.openFiles(count) : words.list.add(count)}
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
        </>
      )}
    </div>
  )
}
