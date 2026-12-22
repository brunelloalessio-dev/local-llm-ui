import { useLanguage } from '../../language'
import type { WhenPick } from './EventWhen'

/**
 * Under the calendar of an event card: from and to (one time only for a reminder), and the tick that takes the
 * times away. An end earlier than the start is on the day after, and it says so.
 *
 * @param props.when the day and time chosen so far
 * @returns the row of times
 */
export function EventTimes({ when }: { when: WhenPick }) {
  const words = useLanguage().testi.calendar.event.when
  const { proposal, moment, setMoment } = when
  const reminder = proposal.reminder === true
  /** Changes one time. ! An emptied field changes nothing: an event cannot start at no time. */
  const change = (part: 'from' | 'to', value: string) => value && setMoment({ ...moment, [part]: value })
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
      {!moment.allDay && (
        <>
          <label className="flex items-center gap-2 text-sm">
            {reminder ? words.at : words.from}
            <input
              type="time"
              value={moment.from}
              onChange={(event) => change('from', event.target.value)}
              className="field w-28"
            />
          </label>
          {!reminder && (
            <label className="flex items-center gap-2 text-sm">
              {words.to}
              <input
                type="time"
                value={moment.to}
                onChange={(event) => change('to', event.target.value)}
                className="field w-28"
              />
            </label>
          )}
          {!reminder && moment.to <= moment.from && <span className="text-xs text-white/70">{words.nextDay}</span>}
        </>
      )}
      <label className="flex min-h-9 items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={moment.allDay}
          onChange={(event) => setMoment({ ...moment, allDay: event.target.checked })}
          className="size-4"
        />
        {reminder ? words.noTime : words.allDay}
      </label>
    </div>
  )
}
