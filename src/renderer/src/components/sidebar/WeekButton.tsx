import { CalendarDays } from 'lucide-react'
import { useLanguage } from '../../language'
import { showWeek } from './weekSheetStore'

/**
 * The sidebar entry that opens this week's events and reminders.
 *
 * @returns the button
 */
export function WeekButton() {
  const { testi } = useLanguage()
  return (
    <button
      type="button"
      onClick={() => showWeek(true)}
      className="press mt-1 flex w-full items-center gap-2 rounded-2xl px-3 py-3 text-left text-base text-white hover:bg-white/10 md:rounded-xl md:px-2.5 md:py-2 md:text-sm"
    >
      <CalendarDays size={16} strokeWidth={1.75} />
      {testi.week.menu}
    </button>
  )
}
