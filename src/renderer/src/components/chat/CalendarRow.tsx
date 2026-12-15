import { CalendarDays } from 'lucide-react'
import type { EventOnMessage } from '../../../../shared/calendarEvent'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'
import type { useEventPicks } from './useEventPicks'

/**
 * The calendar (or, for a reminder, the list) the card's event goes into, before it is added. The
 * icon carries the colour of the chosen one, as in the Calendar app. Shown only with a choice to make.
 *
 * @param props.card the proposal, with the calendars the computer offered, the default first
 * @param props.picks what is chosen so far, from `useEventPicks`
 * @returns the menu, with its icon in place of a written name, or nothing
 */
export function CalendarRow({
  card,
  picks
}: {
  card: EventOnMessage
  picks: Pick<ReturnType<typeof useEventPicks>, 'calendarId' | 'setCalendar'>
}) {
  const words = useLanguage().testi.calendar.event
  const calendars = card.calendars ?? []
  if (calendars.length < 2) return null
  const chosen = calendars.find((calendar) => calendar.id === picks.calendarId) ?? calendars[0]
  const icon = (
    <span className="flex items-center gap-1.5" aria-hidden="true">
      <CalendarDays size={14} />
      {/* The colour comes from the Calendar app, not from the theme. */}
      {chosen.color && <span className="size-2 rounded-full" style={{ backgroundColor: chosen.color }} />}
    </span>
  )
  const label = card.proposal.reminder ? words.listLabel : words.calendarLabel
  return (
    <ChoiceNameContext.Provider value={{ label, icon }}>
      <Select
        value={chosen.id}
        onChange={picks.setCalendar}
        options={calendars.map((calendar): [string, string] => [calendar.id, calendar.title])}
      />
    </ChoiceNameContext.Provider>
  )
}
