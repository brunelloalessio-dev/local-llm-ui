import { useState, type KeyboardEvent } from 'react'
import { localDay } from '../../../../shared/dayKey'
import type { Source } from '../../../../shared/dossier'
import {
  firstMonth,
  placeIn,
  type TimelineItem,
  type TimelineMonth,
  type TimelineProject
} from '../../../../shared/timeline'
import { useLanguage } from '../../language'
import { TimelineRow } from './TimelineRow'

/** A document is a ring, the rest a full dot; in amber what comes within a month. */
const dotOf = ({ kind, soon }: TimelineItem): string =>
  kind === 'document' ? 'bg-overlay ring-2 ring-inset ring-white' : soon ? 'bg-accent' : 'bg-white'

/**
 * Moves the focus between the months that have something: left and right, or to the first and the last. A row of time
 * has two ends: from the last one it does not go back to the first.
 *
 * @param event - the key press on the row
 */
function moveFocus(event: KeyboardEvent<HTMLElement>): void {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
  const months = [...event.currentTarget.querySelectorAll<HTMLElement>('button:enabled')]
  const at = months.indexOf(event.target as HTMLElement)
  const last = months.length - 1
  const to = { ArrowLeft: Math.max(0, at - 1), ArrowRight: Math.min(last, at + 1), Home: 0, End: last }[event.key]
  if (at < 0 || to === undefined) return
  event.preventDefault()
  months[to].focus()
}

/**
 * Things on a row of twelve months (proposal A of 24/12/2026), in the dossier of a project and in the week sheet. A
 * click on a month shows what is in it. With the keyboard the row is one stop, and the arrows go from month to month.
 *
 * @param props.months the months, from `timelineOf` or `comingMonths`
 * @param props.now today
 * @param props.onOpen opens a document at its page, or null where it cannot be opened
 * @returns the row and the month that is open
 */
export function TimelineMonths({
  months,
  now,
  onOpen
}: {
  months: TimelineMonth[]
  now: Date
  onOpen: ((source: Source, project?: TimelineProject) => void) | null
}) {
  const { dossier: words, week } = useLanguage().testi
  // Undefined until someone chooses: the first month still to come opens by itself, also when documents arrive later.
  const [picked, setPicked] = useState<string>()
  const [focused, setFocused] = useState('')
  const full = months.filter(({ items }) => items.length).map(({ key }) => key)
  // The last thing of a month may be taken away while it is open.
  const open = picked === '' || (picked && full.includes(picked)) ? picked : firstMonth(months, now)
  const stop = [focused, open, full[0]].find((key) => full.includes(key))
  const today = localDay(now)
  const name = (key: string, month: 'short' | 'long') =>
    new Date(Number(key.slice(0, 4)), Number(key.slice(5)) - 1, 1).toLocaleDateString(week.deadlines.locale, {
      month,
      ...(month === 'long' && { year: 'numeric' })
    })
  const shown = months.find(({ key }) => key === open)
  return (
    <>
      <div className="relative mt-3">
        <span aria-hidden="true" className="absolute inset-x-0 top-5 h-px bg-white/20" />
        <div
          role="toolbar"
          aria-label={words.timeline.months}
          onKeyDown={moveFocus}
          className="relative grid grid-cols-12"
        >
          {months.map(({ key, days, items }) => (
            <button
              key={key}
              type="button"
              disabled={!items.length}
              tabIndex={key === stop ? 0 : -1}
              aria-expanded={open === key}
              aria-current={today.startsWith(key) ? 'date' : undefined}
              aria-label={words.timeline.month(name(key, 'long'), items.length)}
              onFocus={() => setFocused(key)}
              onClick={() => setPicked(open === key ? '' : key)}
              className={`relative h-14 rounded-lg enabled:hover:bg-white/5 ${open === key ? 'bg-white/10' : ''}`}
            >
              {today.startsWith(key) && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 h-6 w-px bg-accent"
                  style={{ left: `${placeIn(today, days) * 100}%` }}
                />
              )}
              {items.map((item, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  className={`absolute top-5 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${dotOf(item)}`}
                  style={{ left: `${placeIn(item.day, days) * 100}%` }}
                />
              ))}
              <span aria-hidden="true" className="absolute inset-x-0 bottom-1 text-micro text-white/70">
                {name(key, 'short')}
              </span>
            </button>
          ))}
        </div>
      </div>
      {shown && shown.items.length > 0 && (
        <ul aria-label={name(shown.key, 'long')} className="mt-1 divide-y divide-white/10">
          {shown.items.map((item, index) => (
            <TimelineRow key={index} item={item} now={now} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </>
  )
}
