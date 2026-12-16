// Goes back to a step of a coding chat: undoes the later file steps one by one, from the most recent,
// with the copies kept for «Undo». The chat and the commands run stay as they are.
import type { CodingAction } from '../../shared/coding'
import { rewindPlan } from '../../shared/codingRewind'
import { insideRepo } from './confine'
import { undoChange } from './files'

/** How going back went. */
export type RewindResult =
  | { ok: true; undone: number }
  /** Stopped at `at` (changed by someone else, its copy gone, or out of the repository); `left` are the files not put back. */
  | { ok: false; why: 'changed' | 'gone' | 'path' | 'nothing'; at: string; left: string[] }

/**
 * A file of the record inside the repository, or null if it is outside or the repository is gone.
 *
 * @param repoPath - the repository's folder
 * @param target - the file as the record names it
 * @returns the confined path, or null
 */
function confined(repoPath: string, target: string): { full: string } | null {
  try {
    return insideRepo(repoPath, target, true)
  } catch {
    return null
  }
}

/**
 * Undoes one step, turning a copy that cannot be read or a file that cannot be written into «gone», so
 * the steps already put back are still marked and saved.
 *
 * @param conversationId - the chat, for the copies
 * @param full - the confined path
 * @param step - the step to undo
 * @returns what `undoChange` says, or `gone` when it failed
 */
function safeUndo(conversationId: string, full: string, step: CodingAction): 'ok' | 'changed' | 'gone' {
  try {
    return undoChange(conversationId, full, step.backup ?? '', step.after ?? '')
  } catch {
    return 'gone'
  }
}

/**
 * Undoes, from the most recent, every file step after the chosen one. It stops at the first file that
 * cannot be put back, so nothing older is undone over a file someone changed since.
 * The steps undone are marked `undone` in the record; the caller saves the chat.
 *
 * @param conversationId - the chat, for the copies
 * @param repoPath - the repository's folder
 * @param log - the chat's record, oldest first
 * @param actionId - the step to go back to
 * @returns how many steps were undone, or where it stopped and what is left
 */
export function rewindTo(
  conversationId: string,
  repoPath: string,
  log: CodingAction[],
  actionId: string
): RewindResult {
  const plan = rewindPlan(log, actionId)
  if (!plan || plan.steps.length === 0) return { ok: false, why: 'nothing', at: '', left: [] }
  for (const [index, step] of plan.steps.entries()) {
    // ! The path is confined again: the record names a file, never where to write.
    const place = confined(repoPath, step.target)
    const result = place ? safeUndo(conversationId, place.full, step) : 'path'
    if (result !== 'ok') {
      const left = [...new Set(plan.steps.slice(index).map((item) => item.target))]
      return { ok: false, why: result, at: step.target, left }
    }
    step.undone = true
  }
  return { ok: true, undone: plan.steps.length }
}
