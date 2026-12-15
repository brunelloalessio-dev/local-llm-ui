import { ChevronDown } from 'lucide-react'
import type { EventOnMessage } from '../../../../shared/calendarEvent'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { answeredLine, shortWhen } from './eventLines'
import { weekdayOf } from './EventSummary'
import { OverlapLine } from './OverlapLine'
import { RepeatRow } from './RepeatRow'
import type { EventListPicks } from './useEventListPicks'

/**
 * One event of a card with more than one: a tick, the title with its day and time, and a button that
 * opens its repetition. Once answered, the row says what happened to it.
 *
 * @param props.event the event
 * @param props.index its place on the card
 * @param props.list the choices of the whole card
 * @returns the row
 */
export function EventListRow({ event, index, list }: { event: EventOnMessage; index: number; list: EventListPicks }) {
  const words = useLanguage().testi.calendar.event
  const { proposal } = event
  const weekday = weekdayOf(proposal)
  if (event.state !== 'proposed')
    return (
      <li className="py-1 text-xs text-white/70">
        <span className="text-white">{proposal.title}</span> · {answeredLine(event, words, weekday)}
      </li>
    )
  const open = list.open === index
  return (
    <li className="py-1">
      <div className="flex min-h-9 items-center gap-3">
        <input
          type="checkbox"
          checked={list.ticked(index)}
          onChange={() => list.toggle(index)}
          aria-label={words.list.tick(proposal.title)}
          className="size-4 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <span className="block break-words text-sm font-medium">{proposal.title}</span>
          <span className="block text-xs text-white/70">
            {shortWhen(proposal, words)}
            {proposal.location ? ` · ${proposal.location}` : ''}
          </span>
        </div>
        <Hint text={words.list.more(proposal.title)}>
          <button
            type="button"
            aria-label={words.list.more(proposal.title)}
            aria-expanded={open}
            onClick={() => list.setOpen(open ? null : index)}
            className="btn-icon"
          >
            <ChevronDown size={16} className={open ? 'rotate-180' : ''} aria-hidden="true" />
          </button>
        </Hint>
      </div>
      {open && (
        <div className="mt-2 pl-7">
          <RepeatRow
            value={list.repeatOf(index)}
            weekday={weekday}
            onChange={(value) => list.setRepeat(index, value)}
          />
        </div>
      )}
      <OverlapLine overlaps={event.overlaps} />
    </li>
  )
}
