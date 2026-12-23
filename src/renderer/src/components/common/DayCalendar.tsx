import { DayPicker } from 'react-day-picker'
import { enUS } from 'react-day-picker/locale/en-US'
import { it } from 'react-day-picker/locale/it'
import { localDay } from '../../../../shared/dayKey'
import { dateOfDay } from '../../../../shared/digest'
import { useLanguage } from '../../language'
import { MonthButton } from './MonthButton'

const LOCALES = { it, en: enUS }

/** The look of every part: days are 36 px like the other controls, the picked one is cream. */
const LOOK = {
  months: 'relative w-fit',
  month_caption: 'flex h-9 items-center pl-3 text-sm font-medium first-letter:uppercase',
  caption_label: 'first-letter:uppercase',
  nav: 'absolute right-0 top-0 flex h-9 items-center',
  button_previous: 'btn-icon aria-disabled:opacity-30',
  button_next: 'btn-icon aria-disabled:opacity-30',
  chevron: 'size-3.5 fill-current',
  month_grid: 'mt-1 border-collapse',
  weekday: 'size-9 text-xs font-normal text-white/70',
  day: 'p-0 text-center',
  day_button:
    'size-9 rounded-full text-sm tabular-nums hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent',
  today: '[&>button]:border [&>button]:border-white/20',
  selected: '[&>button]:bg-cream [&>button]:text-cream-ink [&>button]:hover:bg-cream-hover'
}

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
      locale={LOCALES[lingua]}
      weekStartsOn={1}
      classNames={LOOK}
      components={{ PreviousMonthButton: MonthButton, NextMonthButton: MonthButton }}
    />
  )
}
