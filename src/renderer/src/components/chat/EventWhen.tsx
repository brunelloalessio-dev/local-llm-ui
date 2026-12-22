import { useState } from 'react'
import { CalendarDays, ChevronsUpDown } from 'lucide-react'
import type { EventProposal } from '../../../../shared/calendarEvent'
import type { Moment } from '../../../../shared/eventMoment'
import { useLanguage } from '../../language'
import { DayCalendar } from '../common/DayCalendar'
import { EventTimes } from './EventTimes'
import { shortWhen } from './eventLines'

/** The day and time chosen for an event, and how to change them. */
export type WhenPick = {
  /** The event as it stands, already moved. */
  proposal: EventProposal
  moment: Moment
  setMoment: (moment: Moment) => void
}

/**
 * The day and time of an event as one of the menus of its card: pressed, it opens a calendar with the times below
 * the row of menus. ! It must be a direct child of a wrapping flex row: the calendar takes a line of its own there.
 *
 * @param props.when the day and time chosen so far
 * @returns the menu, and the calendar while it is open
 */
export function EventWhen({ when }: { when: WhenPick }) {
  const words = useLanguage().testi.calendar.event
  const [open, setOpen] = useState(false)
  const { proposal, moment, setMoment } = when
  const text = shortWhen(proposal, words)
  return (
    <>
      <button
        type="button"
        aria-label={words.when.label(text)}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-9 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] py-1 pl-3.5 pr-3 text-left text-sm hover:bg-white/10 aria-expanded:border-white/20"
      >
        <CalendarDays size={14} className="shrink-0" aria-hidden="true" />
        {text}
        <ChevronsUpDown size={14} className="ml-1 shrink-0" aria-hidden="true" />
      </button>
      {open && (
        <div className="order-last basis-full">
          <DayCalendar day={moment.day} onPick={(day) => setMoment({ ...moment, day })} />
          <EventTimes when={when} />
        </div>
      )}
    </>
  )
}
