import type { EventOnMessage } from '../../../../shared/calendarEvent'
import { AlertRow } from './AlertRow'
import { CalendarRow } from './CalendarRow'
import { weekdayOf } from './EventSummary'
import { EventWhen } from './EventWhen'
import { RepeatRow } from './RepeatRow'
import type { useEventPicks } from './useEventPicks'

/**
 * The menus of an event card, side by side: day and time, repetition, alert (events only) and, when the computer
 * offered more than one, the calendar or list.
 *
 * @param props.card the proposal as it stands, moved if a day was picked
 * @param props.picks what is chosen so far, from `useEventPicks`
 * @returns the row of menus
 */
export function EventMenus({ card, picks }: { card: EventOnMessage; picks: ReturnType<typeof useEventPicks> }) {
  const reminder = card.proposal.reminder === true
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <EventWhen when={picks} />
      <RepeatRow value={picks.repeat} weekday={weekdayOf(card.proposal)} onChange={picks.setRepeat} />
      {!reminder && <AlertRow value={picks.alert} allDay={card.proposal.allDay} onChange={picks.setAlert} />}
      <CalendarRow card={card} picks={picks} />
    </div>
  )
}
