import type { CodingAction } from '../../../../shared/coding'
import type { Testi } from '../../../../shared/lingue/it'

/**
 * The line of one step of the record, as the log shows it.
 *
 * @param steps - the words of the steps
 * @param action - the step
 * @returns for example «Edited src/a.ts»
 */
export function stepLine(steps: Testi['coding']['steps'], action: CodingAction): string {
  if (action.kind === 'command') return action.ok ? steps.command(action.target) : steps.failed(action.target)
  if (action.kind === 'delete') return steps.delete(action.target)
  return action.kind === 'edit' ? steps.edit(action.target) : steps.write(action.target)
}
