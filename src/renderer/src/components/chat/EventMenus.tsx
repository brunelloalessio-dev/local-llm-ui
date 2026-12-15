import type { EventOnMessage } from '../../../../shared/calendarEvent'
import { AlertRow } from './AlertRow'
import { CalendarRow } from './CalendarRow'
import { RepeatRow } from './RepeatRow'
import type { useEventPicks } from './useEventPicks'

/**
 * The menus of an event card, side by side: repetition, alert (events only) and, when the computer
 * offered more than one, the calendar or list.
 *
 * @param props.card the proposal on the message
 * @param props.picks what is chosen so far, from `useEventPicks`
 * @param props.weekday the day of the week of the first time, 0 is Sunday
 * @returns the row of menus
 */
export function EventMenus({
  card,
  picks,
  weekday
}: {
  card: EventOnMessage
  picks: ReturnType<typeof useEventPicks>
  weekday: number
}) {
  const reminder = card.proposal.reminder === true
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <RepeatRow value={picks.repeat} weekday={weekday} onChange={picks.setRepeat} />
      {!reminder && <AlertRow value={picks.alert} allDay={card.proposal.allDay} onChange={picks.setAlert} />}
      <CalendarRow card={card} picks={picks} />
    </div>
  )
}
