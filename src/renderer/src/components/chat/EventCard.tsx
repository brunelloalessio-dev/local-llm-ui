import { useState } from 'react'
import { CalendarPlus, ListTodo } from 'lucide-react'
import type { Alert, EventOnMessage, EventProposal, Repeat } from '../../../../shared/calendarEvent'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useChatCommands } from './conversation'
import { AlertRow } from './AlertRow'
import { RepeatRow } from './RepeatRow'

/** The texts of the event card. */
type EventWords = ReturnType<typeof useLanguage>['testi']['calendar']['event']

/**
 * The time of an event as one line: `09:30–10:30`, or «all day» (with the last day if it lasts more).
 *
 * @param event the proposal
 * @param allDay the words for an all-day event
 * @returns the line
 */
function timeLine(event: EventProposal, allDay: string): string {
  if (!event.allDay)
    return `${event.start.slice(11)}–${event.end.slice(event.end.startsWith(event.start.slice(0, 10)) ? 11 : 0)}`
  return event.end === event.start ? allDay : `${allDay} · ${event.start} – ${event.end}`
}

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
  const { lingua, testi } = useLanguage()
  const words = testi.calendar.event
  const { onEvent } = useChatCommands()
  const [problem, setProblem] = useState('')
  const [waiting, setWaiting] = useState(false)
  // What the menu says; until it is touched, what the model proposed.
  const [picked, setPicked] = useState<Repeat | 'none'>()
  const [warn, setWarn] = useState<Alert | 'none'>()
  const card = message.calendarEvent
  if (!card) return null

  const reminder = card.proposal.reminder === true
  const file = card.proposal.opensFile === true && !reminder
  const { proposal } = card
  const [year, month, day] = proposal.start.slice(0, 10).split('-').map(Number)
  const dayOfWeek = new Date(year, month - 1, day).getDay()
  const weekday = words.weekdays[dayOfWeek]
  const repeat = picked ?? proposal.repeat ?? 'none'
  const alert = warn ?? proposal.alert ?? 'none'
  if (card.state !== 'proposed')
    return <p className="mt-3 text-xs text-white/70">{answeredLine(card, words, dayOfWeek)}</p>

  /**
   * Sends the choice and shows why it did not work.
   *
   * @param choice what the user pressed
   */
  async function choose(choice: 'aggiungi' | 'no') {
    setWaiting(true)
    setProblem(await onEvent(message.id, choice, repeat, reminder ? undefined : String(alert)))
    setWaiting(false)
  }

  return (
    <div className="answer-card">
      <p className="card-head">
        {reminder ? <ListTodo size={14} aria-hidden="true" /> : <CalendarPlus size={14} aria-hidden="true" />}
        {reminder ? words.reminder.cardTitle : words.cardTitle}
      </p>
      <div className="mt-2 flex items-center gap-3">
        {reminder ? (
          // An empty circle, like the one that is ticked in the Reminders app.
          <span className="ml-3 mr-2 size-6 shrink-0 rounded-full border-2 border-white/20" aria-hidden="true" />
        ) : (
          <div className="w-12 shrink-0 rounded-xl bg-white/10 py-1 text-center" aria-hidden="true">
            <span className="block text-micro leading-3 tracking-wider text-white/70">{words.months[month - 1]}</span>
            <span className="block text-2xl leading-7 tabular-nums">{day}</span>
            <span className="block text-micro leading-3 text-white/70">{weekday}</span>
          </div>
        )}
        <div className="min-w-0">
          <span className="block break-words text-sm font-medium">{proposal.title}</span>
          <span className="block text-xs text-white/70">
            {reminder
              ? `${weekday} ${day} ${words.months[month - 1].toLowerCase()}${proposal.allDay ? '' : ` · ${proposal.start.slice(11)}`}`
              : timeLine(proposal, words.allDay)}
            {proposal.location ? ` · ${proposal.location}` : ''}
          </span>
          <span className="block text-xs text-white/70">
            {reminder ? words.reminder.defaultList : file ? words.fileNote : words.defaultCalendar}
          </span>
        </div>
      </div>
      {card.overlaps?.length ? (
        <p className="mt-2 text-xs text-amber-100/80" role="note">
          {words.overlaps(
            new Intl.ListFormat(lingua, { type: 'conjunction' }).format(
              card.overlaps.map((item) => `«${item.title}» ${item.from}–${item.to}`)
            )
          )}
        </p>
      ) : null}
      {proposal.notes && (
        <p className="mt-2 max-h-24 overflow-y-auto whitespace-pre-wrap text-xs text-white/70">{proposal.notes}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <RepeatRow value={repeat} weekday={dayOfWeek} onChange={setPicked} />
        {!reminder && <AlertRow value={alert} allDay={proposal.allDay} onChange={setWarn} />}
      </div>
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
