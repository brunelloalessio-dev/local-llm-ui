import { CalendarDays } from 'lucide-react'
import { NAMED_MONTH_DAYS, type MonthDay } from '../../../../shared/monthDay'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'
import { AutomationDays } from './AutomationDays'
import { useAutomationSheetState } from './automationSheet'

/**
 * When the automation repeats: «Every week» on the chosen weekdays, or «Every month» on one day of
 * the month picked from a menu (a numbered day, the last one, the first or last working day).
 * No props: it reads and writes the draft of the sheet.
 *
 * @returns the field
 */
export function AutomationRepeat() {
  const { draft, texts, update } = useAutomationSheetState()
  if (!draft || draft.beforeEvent) return null
  const monthDay = draft.monthDay
  const monthly = monthDay !== undefined
  const choices: [boolean, string][] = [
    [false, texts.weekly],
    [true, texts.monthlyChoice]
  ]
  const days: [string, string][] = [
    ...NAMED_MONTH_DAYS.map((name): [string, string] => [name, texts.monthDays[name]]),
    ...Array.from({ length: 31 }, (_, index): [string, string] => [String(index + 1), texts.monthDayOption(index + 1)])
  ]
  return (
    <div>
      <span className="mb-1 block text-xs text-white/70">{texts.onDays}</span>
      <div className="mb-2 flex gap-1.5" role="group" aria-label={texts.onDays}>
        {choices.map(([value, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={monthly === value}
            onClick={() => update('monthDay', value ? (monthDay ?? 1) : undefined)}
            className={`min-h-9 py-1 rounded-full px-3 text-sm ${monthly === value ? 'tono' : 'text-white hover:bg-white/10'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {monthly ? (
        <>
          <ChoiceNameContext.Provider
            value={{ label: texts.monthDay, icon: <CalendarDays size={14} aria-hidden="true" /> }}
          >
            <Select
              value={String(monthDay)}
              options={days}
              onChange={(id) => update('monthDay', (/^\d+$/.test(id) ? Number(id) : id) as MonthDay)}
            />
          </ChoiceNameContext.Provider>
          {typeof monthDay === 'number' && monthDay > 28 && (
            <p className="mt-1 text-xs leading-5 text-white/70">{texts.shortMonths}</p>
          )}
        </>
      ) : (
        <AutomationDays />
      )}
    </div>
  )
}
