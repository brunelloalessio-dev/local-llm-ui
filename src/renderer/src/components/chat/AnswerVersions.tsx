import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useAnswer } from './answerView'

/**
 * The arrows that move between the versions of a redone answer.
 *
 * @returns the arrows, or nothing while the answer is being written or there is only one version
 */
export function AnswerVersions() {
  const { canRetry, streaming, previous, view, setView, shown, labels } = useAnswer()
  if (!canRetry || streaming || previous <= 0) return null
  return (
    <div className="mt-3 flex items-center gap-1" aria-label={labels.versions}>
      <button
        type="button"
        aria-label={labels.previousAnswer}
        disabled={view === 0}
        onClick={() => setView((current) => Math.max(0, current - 1))}
        className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 disabled:opacity-30"
      >
        <ChevronLeft size={16} />
      </button>
      <span className="text-xs text-white/45">
        {labels.versionOf(view + 1, previous + 1)}
        {shown.modello ? ` · ${shown.modello}` : ''}
      </span>
      <button
        type="button"
        aria-label={labels.nextAnswer}
        disabled={view >= previous}
        onClick={() => setView((current) => Math.min(previous, current + 1))}
        className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 disabled:opacity-30"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  )
}
