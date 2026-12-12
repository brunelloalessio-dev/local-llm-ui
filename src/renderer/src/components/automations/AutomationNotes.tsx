import { Undo2 } from 'lucide-react'
import { AUTOMATION_NOTES_MAX } from '../../../../shared/limits'
import { useAutomationSheetState } from './automationSheet'

/**
 * The notes the automation keeps from one run to the next: the model rewrites them at the end of a run,
 * and here the person reads them, changes them or goes back one step. Shown only for an automation that
 * is already saved (a new one has nothing yet) or already has notes.
 *
 * @returns the field, or nothing
 */
export function AutomationNotes() {
  const { draft, saved, texts, update } = useAutomationSheetState()
  if (!draft || (!saved && !draft.notes)) return null
  const before = saved?.notesBefore
  return (
    <div className="block">
      <span className="mb-1 flex items-center justify-between text-xs text-white/50">
        {texts.notes}
        {before && before !== draft.notes && (
          <button type="button" onClick={() => update('notes', before)} className="btn btn-ghost">
            <Undo2 size={12} aria-hidden="true" />
            {texts.notesBack}
          </button>
        )}
      </span>
      <textarea
        value={draft.notes}
        maxLength={AUTOMATION_NOTES_MAX}
        rows={3}
        placeholder={texts.notesPlaceholder}
        onChange={(event) => update('notes', event.target.value)}
        className="field resize-y"
      />
      <p className="mt-1 text-xs leading-5 text-white/50">{texts.notesHelp}</p>
    </div>
  )
}
