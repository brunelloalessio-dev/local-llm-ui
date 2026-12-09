import { useAnswer } from './answerView'

/**
 * The note shown when a branch cannot start from this answer.
 *
 * @returns the note, or nothing
 */
export function BranchNote() {
  const { branchNote, labels } = useAnswer()
  if (!branchNote) return null
  return (
    <p role="status" className="mt-1 px-2 text-xs text-white/50">
      {labels.branchBlocked}
    </p>
  )
}
