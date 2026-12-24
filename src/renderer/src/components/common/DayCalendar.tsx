import { DayPicker } from 'react-day-picker'
import { localDay } from '../../../../shared/dayKey'
import { dateOfDay } from '../../../../shared/digest'
import { useLanguage } from '../../language'
import { CALENDAR_LOCALES, CALENDAR_LOOK } from './calendarLook'
import { MonthButton } from './MonthButton'

/**
 * A month to pick a day from, with the mouse, a finger or the arrow keys. Weeks start on Monday, as everywhere here.
 *
 * @param props.day the picked day as `yyyy-MM-dd`, or nothing yet
 * @param props.from the first day that can be picked; missing: any
 * @param props.onPick called with the day picked, as `yyyy-MM-dd`
 * @returns the calendar
 */
export function DayCalendar({ day, from, onPick }: { day?: string; from?: string; onPick: (day: string) => void }) {
  const { lingua } = useLanguage()
  const picked = day ? dateOfDay(day) : undefined
  return (
    <DayPicker
      mode="single"
      required
      selected={picked}
      defaultMonth={picked ?? (from ? dateOfDay(from) : undefined)}
      disabled={from ? { before: dateOfDay(from) } : undefined}
      onSelect={(date) => onPick(localDay(date))}
      locale={CALENDAR_LOCALES[lingua]}
      weekStartsOn={1}
      classNames={CALENDAR_LOOK}
      components={{ PreviousMonthButton: MonthButton, NextMonthButton: MonthButton }}
    />
  )
}
