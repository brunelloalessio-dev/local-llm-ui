import type { EventOnMessage, EventProposal } from '../../../../shared/calendarEvent'
import { useLanguage } from '../../language'
import type { EventWords } from './eventLines'

/**
 * The time of an event as one line: `09:30–10:30` (saying so when it ends the day after), or «all day» (with the
 * last day if it lasts more).
 *
 * @param event the proposal
 * @param words the texts of the card
 * @returns the line
 */
function timeLine(event: EventProposal, words: EventWords): string {
  const { allDay } = words
  if (!event.allDay) {
    // An event with times lasts a day at most: another date is the day after.
    const after = event.end.startsWith(event.start.slice(0, 10)) ? '' : ` ${words.when.nextDay}`
    return `${event.start.slice(11)}–${event.end.slice(11)}${after}`
  }
  return event.end === event.start ? allDay : `${allDay} · ${event.start} – ${event.end}`
}

/**
 * The day of the week of the first time of a proposal.
 *
 * @param proposal the event or reminder
 * @returns 0 for Sunday to 6 for Saturday
 */
export function weekdayOf(proposal: EventProposal): number {
  const [year, month, day] = proposal.start.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day).getDay()
}

/**
 * The top of an event card: the day big on the left (an empty circle for a reminder), then title,
 * time, place and, without a menu of calendars, where it will go.
 *
 * @param props.card the proposal on the message
 * @returns the summary row
 */
export function EventSummary({ card }: { card: EventOnMessage }) {
  const words = useLanguage().testi.calendar.event
  const { proposal } = card
  const reminder = proposal.reminder === true
  const file = proposal.opensFile === true && !reminder
  const [, month, day] = proposal.start.slice(0, 10).split('-').map(Number)
  const weekday = words.weekdays[weekdayOf(proposal)]
  return (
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
            : timeLine(proposal, words)}
          {proposal.location ? ` · ${proposal.location}` : ''}
        </span>
        {/* With a menu of calendars, the menu says where it goes. */}
        {!card.calendars && (
          <span className="block text-xs text-white/70">
            {reminder ? words.reminder.defaultList : file ? words.fileNote : words.defaultCalendar}
          </span>
        )}
      </div>
    </div>
  )
}
