import { RotateCcw, Undo2 } from 'lucide-react'
import type { CodingAction } from '../../../../shared/coding'
import { rewindPlan } from '../../../../shared/codingRewind'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'

/**
 * The line of one step of the record, as the log shows it.
 *
 * @param steps - the words of the steps
 * @param action - the step
 * @returns for example «Edited src/a.ts»
 */
export function stepLine(
  steps: ReturnType<typeof useLanguage>['testi']['coding']['steps'],
  action: CodingAction
): string {
  if (action.kind === 'command') return action.ok ? steps.command(action.target) : steps.failed(action.target)
  if (action.kind === 'delete') return steps.delete(action.target)
  return action.kind === 'edit' ? steps.edit(action.target) : steps.write(action.target)
}

/**
 * One step of the coding log: what it did, when and from where, «Undo» for a file step that can be put
 * back, and «Back to here» when file steps after it can be undone.
 *
 * @param props.action the step
 * @param props.log the whole record, oldest first, to know what comes after
 * @param props.onPick called with what was pressed
 * @returns the row
 */
export function CodingLogRow({
  action,
  log,
  onPick
}: {
  action: CodingAction
  log: CodingAction[]
  onPick: (what: 'undo' | 'back') => void
}) {
  const words = useLanguage().testi.coding
  const canGoBack = Boolean(rewindPlan(log, action.id)?.steps.length)
  return (
    <div className="flex items-start gap-2 rounded-lg px-1 py-1.5">
      <div className="min-w-0 flex-1">
        <p className={`break-words font-mono text-xs ${action.undone ? 'text-white/70 line-through' : 'text-white'}`}>
          {stepLine(words.steps, action)}
        </p>
        <p className="text-micro text-white/70">
          {new Date(action.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ·{' '}
          {words.log.by(action.by)}
          {action.undone ? ` · ${words.log.undone}` : ''}
        </p>
      </div>
      {action.backup && !action.undone && (
        <button type="button" onClick={() => onPick('undo')} className="btn btn-ghost shrink-0">
          <Undo2 size={13} aria-hidden="true" />
          {words.log.undo}
        </button>
      )}
      {canGoBack && (
        <Hint text={words.log.back}>
          <button
            type="button"
            aria-label={words.log.back}
            onClick={() => onPick('back')}
            className="btn-icon shrink-0"
          >
            <RotateCcw size={14} aria-hidden="true" />
          </button>
        </Hint>
      )}
    </div>
  )
}
