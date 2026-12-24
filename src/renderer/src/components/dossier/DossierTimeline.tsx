import { useState } from 'react'
import { firstMonth, placeIn, type TimelineItem } from '../../../../shared/timeline'
import { localDay } from '../../../../shared/dayKey'
import { useLanguage } from '../../language'
import { TimelineRow } from './TimelineRow'
import { useDossierView } from './dossierView'

/** A document is a ring, the rest a full dot; in amber what comes within a month. */
const dotOf = ({ kind, soon }: TimelineItem): string =>
  kind === 'document' ? 'bg-overlay ring-2 ring-inset ring-white' : soon ? 'bg-accent' : 'bg-white'

/**
 * The deadlines, the events and the documents of a project on a row of twelve months (proposal A of 24/12/2026). A click
 * on a month shows what is in it. No props.
 *
 * @returns the row and the month that is open, or nothing when every month is empty
 */
export function DossierTimeline() {
  const { dossier: words, week } = useLanguage().testi
  const { timeline: months, now } = useDossierView()
  // Undefined until someone chooses: the first month still to come opens by itself, also when documents arrive later.
  const [picked, setPicked] = useState<string>()
  if (!months.length) return null
  const open = picked ?? firstMonth(months, now)
  const today = localDay(now)
  const name = (key: string, month: 'short' | 'long') =>
    new Date(Number(key.slice(0, 4)), Number(key.slice(5)) - 1, 1).toLocaleDateString(week.deadlines.locale, {
      month,
      ...(month === 'long' && { year: 'numeric' })
    })
  const shown = months.find(({ key }) => key === open)
  return (
    <section aria-label={words.timeline.title}>
      <h3 className="text-ui font-semibold">{words.timeline.title}</h3>
      <div className="relative mt-3">
        <span aria-hidden="true" className="absolute inset-x-0 top-5 h-px bg-white/20" />
        <div className="relative grid grid-cols-12">
          {months.map(({ key, days, items }) => (
            <button
              key={key}
              type="button"
              disabled={!items.length}
              aria-pressed={open === key}
              aria-label={words.timeline.month(name(key, 'long'), items.length)}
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
        <ul className="mt-1 divide-y divide-white/10">
          {shown.items.map((item, index) => (
            <TimelineRow key={index} item={item} />
          ))}
        </ul>
      )}
    </section>
  )
}
