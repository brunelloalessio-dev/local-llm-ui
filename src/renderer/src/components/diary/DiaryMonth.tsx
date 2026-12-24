import { useState } from 'react'
import { DayPicker } from 'react-day-picker'
import { localDay } from '../../../../shared/dayKey'
import { diarySpan } from '../../../../shared/diary'
import { dateOfDay } from '../../../../shared/digest'
import { useLanguage } from '../../language'
import { CALENDAR_LOCALES, CALENDAR_LOOK } from '../common/calendarLook'
import { MonthButton } from '../common/MonthButton'
import { DiaryDayButton } from './DiaryDayButton'
import { useDiaryState } from './diaryState'

/**
 * «Il mese in uno sguardo»: a month with a lit candle on the days that have a page. Only those days can be clicked; the
 * arrows go from the month of the first page to this one.
 *
 * @param props.onOpen called with the day clicked, as `yyyy-MM-dd`
 * @returns the calendar
 */
export function DiaryMonth({ onOpen }: { onOpen: (day: string) => void }) {
  const { lingua, testi } = useLanguage()
  const { diary: words, week } = testi
  const { pages } = useDiaryState()
  const [today] = useState(() => localDay())
  const all = pages ?? []
  const written = new Set(all.map(({ day }) => day))
  const span = diarySpan(all, today)
  /** Whether a day of the calendar has a page. */
  const has = (date: Date) => written.has(localDay(date))
  return (
    <section aria-label={words.month} className="flex justify-center">
      <DayPicker
        defaultMonth={dateOfDay(today)}
        startMonth={dateOfDay(span.from)}
        endMonth={dateOfDay(span.to)}
        modifiers={{ written: has }}
        disabled={(date) => !has(date)}
        onDayClick={(date) => has(date) && onOpen(localDay(date))}
        labels={{
          labelDayButton: (date) => {
            const day = date.toLocaleDateString(week.deadlines.locale, { day: 'numeric', month: 'long' })
            return has(date) ? words.dayWritten(day) : day
          }
        }}
        locale={CALENDAR_LOCALES[lingua]}
        weekStartsOn={1}
        classNames={CALENDAR_LOOK}
        components={{
          PreviousMonthButton: MonthButton,
          NextMonthButton: MonthButton,
          DayButton: DiaryDayButton
        }}
      />
    </section>
  )
}
