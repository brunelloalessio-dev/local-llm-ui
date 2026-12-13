import { useAutomationSheetState } from './automationSheet'

/**
 * The choice of when the automation sends its notification: always, or only when the answer changed.
 * No props: it reads and writes the draft of the sheet.
 *
 * @returns the field
 */
export function AutomationAlert() {
  const { draft, texts, update } = useAutomationSheetState()
  if (!draft) return null
  const choices = [
    { value: false, label: texts.alertAlways },
    { value: true, label: texts.alertChanged }
  ]
  return (
    <div>
      <span className="mb-1 block text-xs text-white/70">{texts.alert}</span>
      <div className="flex gap-1.5" role="group" aria-label={texts.alert}>
        {choices.map(({ value, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={draft.onlyIfChanged === value}
            onClick={() => update('onlyIfChanged', value)}
            className={`min-h-9 py-1 rounded-full px-3 text-sm ${draft.onlyIfChanged === value ? 'tono' : 'text-white hover:bg-white/10'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs leading-5 text-white/70">{texts.alertHelp}</p>
    </div>
  )
}
