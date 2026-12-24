// What the calendars share: the one to pick a day (`DayCalendar`) and the month of the diary.
import { enUS } from 'react-day-picker/locale/en-US'
import { it } from 'react-day-picker/locale/it'

/** The words of the months, by language of the interface. */
export const CALENDAR_LOCALES = { it, en: enUS }

/** The look of every part: days are 36 px like the other controls, the picked one is cream. */
export const CALENDAR_LOOK = {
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
