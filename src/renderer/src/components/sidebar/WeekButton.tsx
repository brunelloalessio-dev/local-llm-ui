import { CalendarDays } from 'lucide-react'
import { useLanguage } from '../../language'
import { HEAD_ENTRY } from './menuStyles'
import { showWeek } from './weekSheetStore'

/**
 * The sidebar entry that opens this week's events and reminders.
 *
 * @returns the button
 */
export function WeekButton() {
  const { testi } = useLanguage()
  return (
    <button type="button" onClick={() => showWeek(true)} className={HEAD_ENTRY}>
      <CalendarDays size={16} strokeWidth={1.75} />
      <span className="max-w-full max-md:text-center max-md:text-micro max-md:leading-3 md:truncate">
        {testi.week.menu}
      </span>
    </button>
  )
}
