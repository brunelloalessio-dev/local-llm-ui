// All the files a coding chat changed, each as one diff from how it was before the chat to how it is
// now, and «Undo» for one of them. Works on the copies kept for every step.
import type { CodingAction } from '../../shared/coding'
import { fileSteps, type CodingChange } from '../../shared/codingRewind'
import { lineDiff } from '../../shared/lineDiff'
import { insideRepo } from './confine'
import { currentText, hashOf, savedBefore, undoChange } from './files'

/**
 * One file of the chat against the copy kept before its first change.
 *
 * @param conversationId - the chat
 * @param repoPath - the repository's folder
 * @param steps - the steps not undone on the file, newest first
 * @returns the change, or null when the file is as it was before or is out of the repository
 */
function changeOf(conversationId: string, repoPath: string, steps: CodingAction[]): CodingChange | null {
  const [newest] = steps
  const oldest = steps[steps.length - 1]
  const path = newest.target
  const place = insideRepo(repoPath, path, true)
  if (!place) return null
  const before = savedBefore(conversationId, oldest.backup ?? '')
  if (before === null) return { path, diff: '', added: 0, removed: 0, problem: 'gone' }
  const now = currentText(place.full)
  if (before.text === (now ?? '') && before.existed === (now !== null)) return null
  const rows = lineDiff(before.text, now ?? '', Number.MAX_SAFE_INTEGER).split('\n')
  const asLeft = newest.after ? now !== null && hashOf(now) === newest.after : now === null
  return {
    path,
    diff: lineDiff(before.text, now ?? ''),
    added: rows.filter((row) => row.startsWith('+')).length,
    removed: rows.filter((row) => row.startsWith('-')).length,
    ...(asLeft ? {} : { problem: 'changed' as const })
  }
}

/**
 * Every file the chat has changed and not undone, in the order they were last written.
 *
 * @param conversationId - the chat
 * @param repoPath - the repository's folder
 * @param log - the chat's record, oldest first
 * @returns one entry per file
 */
export function codingChanges(conversationId: string, repoPath: string, log: CodingAction[]): CodingChange[] {
  return [...fileSteps(log).values()].flatMap((steps) => {
    try {
      const change = changeOf(conversationId, repoPath, steps)
      return change ? [change] : []
    } catch {
      // A file that cannot be read any more: the others are still shown.
      return []
    }
  })
}

/**
 * Puts one file back as it was before the chat, undoing its steps from the newest. It stops at the
 * first that cannot be undone, so nothing is written over a file someone changed since.
 *
 * @param conversationId - the chat
 * @param repoPath - the repository's folder
 * @param log - the chat's record; the steps undone are marked, the caller saves the chat
 * @param path - the file, as the record names it
 * @returns done, or why not: `path` outside the repository or not in the record
 */
export function undoFile(
  conversationId: string,
  repoPath: string,
  log: CodingAction[],
  path: string
): 'ok' | 'changed' | 'gone' | 'path' {
  // ! Only a file the record names: the path never comes from the request itself.
  const steps = fileSteps(log).get(path)
  const place = steps && insideRepo(repoPath, path, true)
  if (!steps || !place) return 'path'
  for (const step of steps) {
    const result = undoChange(conversationId, place.full, step.backup ?? '', step.after ?? '')
    if (result !== 'ok') return result
    step.undone = true
  }
  return 'ok'
}
