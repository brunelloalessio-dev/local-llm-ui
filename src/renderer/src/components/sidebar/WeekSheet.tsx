import { useEffect, useState } from 'react'
import type { WeekAnswer, WeekItem } from '../../../../shared/week'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { DeadlineList } from './DeadlineList'

const NONE: WeekAnswer = { here: false, off: false, denied: false, failed: false, cut: false, keys: [], items: [] }

/**
 * The clock in front of a line. «All day» is only an all-day event.
 * A timed event on a middle day, and a reminder without a time, have no clock.
 *
 * @param item - one line of the week
 * @param allDay - the words for an all-day event
 * @returns the prefix, including the separator, or `''`
 */
function lineClock(item: WeekItem, allDay: string): string {
  if (item.allDay) return `${allDay} · `
  if (item.time) return `${item.time} · `
  return ''
}

/**
 * The notes above the days: missing, off, refused, failed, or cut.
 *
 * @param answer - what the window returned, or null while it is still reading
 * @param texts - the week strings
 * @returns the lines to show
 */
function weekNotes(
  answer: WeekAnswer | null,
  texts: { loading: string; absent: string; off: string; denied: string; failed: string; cut: string }
): string[] {
  if (!answer) return [texts.loading]
  if (!answer.here) return [texts.absent]
  if (answer.off) return [texts.off]
  return [answer.denied ? texts.denied : '', answer.failed ? texts.failed : '', answer.cut ? texts.cut : ''].filter(
    (line) => line !== ''
  )
}

/**
 * The week, Monday to Sunday: the Mac's events and reminders, read and not written.
 * Away from the Mac it only says that the Calendar is not there. Under the days, the deadlines of the documents.
 *
 * @returns the sheet
 */
export function WeekSheet() {
  const { lingua, testi } = useLanguage()
  const texts = testi.week
  const read = window.lume.week?.read
  const [answer, setAnswer] = useState<WeekAnswer | null>(read ? null : NONE)
  useEffect(() => {
    if (!read) return
    let gone = false
    void read()
      .then((value) => {
        if (!gone) setAnswer(value)
      })
      .catch(() => {
        if (!gone) setAnswer(NONE)
      })
    return () => {
      gone = true
    }
  }, [read])

  /** A day heading, in the language of the screen. */
  function dayLabel(key: string): string {
    const [year, month, day] = key.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString(lingua, {
      weekday: 'long',
      day: 'numeric',
      month: 'short'
    })
  }

  const notes = weekNotes(answer, texts)

  return (
    <Sheet title={texts.title} subtitle={texts.subtitle}>
      <div className="space-y-3 text-sm">
        {notes.map((note) => (
          <p key={note} className="text-white/70">
            {note}
          </p>
        ))}
        {answer?.here &&
          !answer.off &&
          answer.keys.map((key) => {
            const items = answer.items.filter((item) => item.day === key)
            return (
              <section key={key}>
                <h3 className="text-sm text-white">{dayLabel(key)}</h3>
                {items.length === 0 ? (
                  <p className="text-xs text-white/70">{texts.empty}</p>
                ) : (
                  <ul className="mt-1 space-y-1">
                    {items.map((item, index) => (
                      <li key={`${item.kind}-${item.title}-${index}`}>
                        <p className="text-sm">
                          {lineClock(item, texts.allDay)}
                          {item.title}
                        </p>
                        <p className="text-xs text-white/70">
                          {item.kind === 'event' ? texts.event : texts.reminder}
                          {item.place ? ` · ${item.place}` : ''}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        <DeadlineList />
      </div>
    </Sheet>
  )
}
