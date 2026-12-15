import { WEEK_ORDER } from '../../../../shared/automations'
import { useAutomationSheetState } from './automationSheet'

/**
 * The days of the week on which a weekly automation runs. Its label is the one of `AutomationRepeat`.
 *
 * @returns the seven buttons
 */
export function AutomationDays() {
  const { draft, texts, update } = useAutomationSheetState()
  if (!draft) return null
  return (
    <div>
      <div className="flex gap-1.5">
        {WEEK_ORDER.map((day) => {
          const chosen = draft.giorni.includes(day)
          return (
            <button
              key={day}
              type="button"
              aria-pressed={chosen}
              aria-label={texts.dayNames[day]}
              title={texts.dayNames[day]}
              onClick={() =>
                update(
                  'giorni',
                  // In order, as the computer saves them: so the comparison with the saved one holds.
                  [0, 1, 2, 3, 4, 5, 6].filter((other) => (other === day ? !chosen : draft.giorni.includes(other)))
                )
              }
              className={`h-9 w-9 rounded-full text-sm uppercase ${chosen ? 'tono font-semibold' : 'bg-white/[0.07] text-white'}`}
            >
              {texts.dayNames[day].charAt(0)}
            </button>
          )
        })}
      </div>
    </div>
  )
}
