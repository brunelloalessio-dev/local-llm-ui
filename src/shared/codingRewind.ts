// «Back to here» on a step of a coding chat's record: which later steps go back, and which cannot.
// Shared so the confirmation the screen shows and what the computer does are the same list.
import type { CodingAction } from './coding'

/** What going back to a step would do. */
export type RewindPlan = {
  /** The later file steps that can be undone, most recent first: the order they are undone in. */
  steps: CodingAction[]
  /** The files those steps touched, each once, most recent first. */
  files: string[]
  /** The commands run after the step: they stay done. */
  commands: string[]
}

/**
 * Plans going back to just after a step: every later write, edit or deletion not undone yet is put
 * back, from the most recent; commands cannot be undone and are only listed.
 *
 * @param log - the chat's record, oldest first
 * @param actionId - the step to go back to; it stays as it is
 * @returns the plan, or null if the step is not in the record
 * @example rewindPlan(log, log[0].id)?.files // ['src/b.ts', 'src/a.ts']
 */
export function rewindPlan(log: CodingAction[], actionId: string): RewindPlan | null {
  const at = log.findIndex((action) => action.id === actionId)
  if (at < 0) return null
  const later = log.slice(at + 1)
  const steps = later.filter((action) => action.kind !== 'command' && action.backup && !action.undone).reverse()
  const commands = later.filter((action) => action.kind === 'command' && action.ok).map((action) => action.target)
  return {
    steps,
    files: [...new Set(steps.map((action) => action.target))],
    commands: [...new Set(commands)]
  }
}

/** One file as a coding chat left it, against how it was before the chat. */
export type CodingChange = {
  /** The file, relative to the repository. */
  path: string
  /** Rows made by `lineDiff`. */
  diff: string
  added: number
  removed: number
  /** `changed` by someone else since, or the copy of before is `gone`: then «Undo» is off. */
  problem?: 'changed' | 'gone'
}

/**
 * The steps not undone on each file, newest first, the files in the order they were last written.
 *
 * @param log - the chat's record, oldest first
 * @returns the steps by file
 */
export function fileSteps(log: CodingAction[]): Map<string, CodingAction[]> {
  const files = new Map<string, CodingAction[]>()
  for (const action of log) {
    if (action.kind === 'command' || !action.backup || action.undone) continue
    const steps = files.get(action.target) ?? []
    files.delete(action.target)
    files.set(action.target, [action, ...steps])
  }
  return files
}
