import { ChevronLeft } from 'lucide-react'
import { shownName } from '../../../../shared/automations'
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
  if (!draft) return null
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
          <AutomationFields />
          <AutomationTrigger />
          <AutomationFolder />
          <AutomationRepeat />
          <AutomationChoices />
          <AutomationAlert />
          <AutomationNotes />
        </fieldset>
        {errorText && <p className="text-xs leading-5 text-red-300">{errorText}</p>}
        <AutomationActions />
        <AutomationHistory />
      </form>
    </Sheet>
  )
}
