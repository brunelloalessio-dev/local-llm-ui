import { useState } from 'react'
import { ChevronLeft, ChevronRight, Columns2 } from 'lucide-react'
import { AnswerCompare } from './AnswerCompare'
import { useAnswer } from './answerView'
import { Hint } from '../common/Hint'
import { CHIP } from './ToolbarMenu'

/**
 * The arrows that move between the versions of a redone answer.
 *
 * @returns the arrows, or nothing while the answer is being written or there is only one version
 */
export function AnswerVersions() {
  const { canRetry, streaming, previous, view, setView, shown, labels } = useAnswer()
  // A translation on screen, with the version it came from just before: it can sit beside it.
  const translation = view === previous && shown.translatedTo ? shown.translatedTo : ''
  const [comparing, setComparing] = useState(false)
  if (!canRetry || streaming || previous <= 0) return null
  return (
    <div className="mt-3 flex items-center gap-1" aria-label={labels.versions}>
      <Hint text={labels.previousAnswer}>
        <button
          type="button"
          aria-label={labels.previousAnswer}
          disabled={view === 0}
          onClick={() => setView((current) => Math.max(0, current - 1))}
          className="btn-icon"
        >
          <ChevronLeft size={16} />
        </button>
      </Hint>
      <span className="text-xs text-white/70">
        {labels.versionOf(view + 1, previous + 1)}
        {shown.modello ? ` · ${shown.modello}` : ''}
      </span>
      <Hint text={labels.nextAnswer}>
        <button
          type="button"
          aria-label={labels.nextAnswer}
          disabled={view >= previous}
          onClick={() => setView((current) => Math.min(previous, current + 1))}
          className="btn-icon"
        >
          <ChevronRight size={16} />
        </button>
      </Hint>
      <Hint text={labels.compare}>
        <button
          type="button"
          aria-label={labels.compare}

          onClick={() => setComparing(true)}
          className="btn-icon"
        >
          <Columns2 size={16} />
        </button>
      </Hint>
      {translation && (
        <button type="button" onClick={() => setComparing(true)} className={`${CHIP} ml-1`}>
          {labels.besideOriginal}
        </button>
      )}
      {comparing && (
        // The earlier version on screen, or the one just before the latest when the latest is shown.
        <AnswerCompare older={Math.min(view, previous - 1)} onClose={() => setComparing(false)} />
      )}
    </div>
  )
}
