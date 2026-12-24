import { useEffect, useState } from 'react'
import type { WeekAnswer } from '../../../../shared/week'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { DeadlineList } from './DeadlineList'
import { HomePageButton } from './HomePageButton'
import { useDeadlines } from './useDeadlines'
import { WeekMonths } from './WeekMonths'
import { WeekRow } from './WeekRow'

const NONE: WeekAnswer = { here: false, off: false, denied: false, failed: false, cut: false, keys: [], items: [] }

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
 * The week, Monday to Sunday: the Mac's events and reminders and the birthdays of the Contacts, read and not written.
 * Away from the Mac it only says that the Calendar is not there. Under the days, the coming months of all the projects and the
 * deadlines of the documents.
 *
 * @returns the sheet
 */
export function WeekSheet() {
  const { lingua, testi } = useLanguage()
  const texts = testi.week
  const deadlines = useDeadlines()
  const read = window.lume.week?.read
  const [answer, setAnswer] = useState<WeekAnswer | null>(read ? null : NONE)
  useEffect(() => {
    if (!read) return
    let gone = false
    void read(true)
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

  const notes = [...weekNotes(answer, texts), ...(answer?.manyBirthdays ? [testi.birthdays.cut] : [])]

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
                      <WeekRow key={`${item.kind}-${item.title}-${index}`} item={item} />
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        <WeekMonths deadlines={deadlines.found?.items ?? null} />
        <DeadlineList deadlines={deadlines} />
        <HomePageButton />
      </div>
    </Sheet>
  )
}
