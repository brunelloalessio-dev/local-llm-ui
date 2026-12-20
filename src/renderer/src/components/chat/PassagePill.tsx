import { useLanguage } from '../../language'
import type { PassagePhase } from './usePassageRedo'

/**
 * The row above the field while a passage is redone in place: «Riscrivo il pezzo…» while the model
 * writes it, then «Pezzo rifatto» with «Annulla» and «Va bene». It stays above the field and not
 * under the passage, where it would cover the next line: the amber underline shows which passage it is.
 *
 * @param props.phase what stage the redo is at; nothing is shown without one
 * @param props.onUndo puts the old answer back
 * @param props.onClose keeps the new passage and takes the row away
 * @returns the row, or null
 */
export function PassagePill({
  phase,
  onUndo,
  onClose
}: {
  phase: PassagePhase
  onUndo: () => void
  onClose: () => void
}) {
  const labels = useLanguage().testi.chat.passage
  if (!phase) return null
  const said = phase === 'working' ? labels.working : phase === 'failed' ? labels.failed : labels.label
  return (
    <div role="status" aria-label={labels.label} className="mb-2 flex flex-wrap items-center gap-2 px-3">
      <p className="min-w-0 flex-1 text-sm text-white">{said}</p>
      {phase === 'done' && (
        <button type="button" onClick={onUndo} className="btn btn-outline shrink-0">
          {labels.undo}
        </button>
      )}
      {phase !== 'working' && (
        <button type="button" onClick={onClose} className="btn btn-outline shrink-0">
          {phase === 'done' ? labels.keep : labels.close}
        </button>
      )}
    </div>
  )
}
