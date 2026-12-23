import { ChevronLeft } from 'lucide-react'
import { MORNING_ID, shownName } from '../../../../shared/automations'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { AutomationActions } from './AutomationActions'
import { AutomationAlert } from './AutomationAlert'
import { AutomationChoices } from './AutomationChoices'
import { AutomationTrigger } from './AutomationTrigger'
import { AutomationRepeat } from './AutomationRepeat'
import { AutomationHistory } from './AutomationHistory'
import { AutomationFields } from './AutomationFields'
import { AutomationFolder } from './AutomationFolder'
import { AutomationNotes } from './AutomationNotes'
import { useAutomationSheetState } from './automationSheet'

/**
 * The form of one automation: what it asks, when, and the buttons.
 *
 * @returns the form inside the sheet
 */
export function AutomationForm() {
  const { draft, saved, texts, readOnly, errorText, show, save } = useAutomationSheetState()
  const inside = useLanguage().testi.morning.chosenInside
  if (!draft) return null
  // The morning sheet is put together by Fioca: only when it comes and how it tells can change.
  const morning = draft.id === MORNING_ID
  return (
    <Sheet title={saved ? shownName(saved, texts) : texts.newTitle}>
      <form
        noValidate
        className="space-y-3 text-sm"
        onSubmit={(event) => {
          event.preventDefault()
          void save().then((ok) => ok && show(null))
        }}
      >
        <button type="button" onClick={() => show(null)} className="-ml-1 flex items-center gap-1 text-white">
          <ChevronLeft size={16} aria-hidden="true" />
          {texts.all}
        </button>
        <fieldset disabled={readOnly} className="space-y-3 disabled:opacity-60">
          {morning && <p className="text-white/70">{inside}</p>}
          <AutomationFields />
          {!morning && <AutomationTrigger />}
          {!morning && <AutomationFolder />}
          <AutomationRepeat />
          {!morning && <AutomationChoices />}
          <AutomationAlert />
          {!morning && <AutomationNotes />}
        </fieldset>
        {errorText && <p className="text-xs leading-5 text-red-300">{errorText}</p>}
        <AutomationActions />
        <AutomationHistory />
      </form>
    </Sheet>
  )
}
