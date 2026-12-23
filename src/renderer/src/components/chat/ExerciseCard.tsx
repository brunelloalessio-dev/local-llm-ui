import { useState } from 'react'
import { Lightbulb } from 'lucide-react'
import { checkResult, type Checked, type Exercise } from '../../../../shared/exercise'
import { EXERCISE_LINE_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'

/** The colour of what is said of an answer. */
const TONES: Record<Checked, string> = { right: 'text-emerald-400', part: 'text-amber-100/80', wrong: 'text-red-300' }

/**
 * «Aiutami, ma non dirmelo»: the hints of an exercise, one more at each click, and a place to check one's own result.
 * The check is done here, without the model. The result shows only with «Tell me the result».
 *
 * @param props.exercise the exercise with its hints
 * @returns the card
 */
export function ExerciseCard({ exercise }: { exercise: Exercise }) {
  const words = useLanguage().testi.paper.exercise
  const { hints, result, values, sure } = exercise
  const [shown, setShown] = useState(1)
  const [typed, setTyped] = useState('')
  const [checked, setChecked] = useState<Checked | null>(null)
  const [told, setTold] = useState(false)
  return (
    <section aria-label={words.title} className="answer-card">
      <p className="card-head">
        <Lightbulb size={14} aria-hidden="true" />
        {words.title}
        <span className="ml-auto">{words.count(shown, hints.length)}</span>
      </p>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-ui" aria-live="polite">
        {hints.slice(0, shown).map((hint) => (
          <li key={hint} className="break-words">
            {hint}
          </li>
        ))}
      </ol>
      <form
        className="mt-3 space-y-3"
        onSubmit={(event) => {
          event.preventDefault()
          if (typed.trim()) setChecked(checkResult(values, typed))
        }}
      >
        {values.length > 0 && (
          <div className="flex gap-2">
            <input
              value={typed}
              maxLength={EXERCISE_LINE_MAX}
              aria-label={words.label}
              placeholder={words.label}
              onChange={(event) => {
                setTyped(event.target.value)
                setChecked(null)
              }}
              className="field min-w-0 flex-1"
            />
            <button type="submit" className="btn btn-outline">
              {words.check}
            </button>
          </div>
        )}
        <div role="status" className="text-sm">
          {checked && <p className={TONES[checked]}>{words[checked]}</p>}
          {told && <p>{words.result(result)}</p>}
          {(checked || told) && !sure && <p className="text-xs text-white/70">{words.unsure}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {shown < hints.length && (
            <button type="button" onClick={() => setShown(shown + 1)} className="btn btn-outline">
              {words.next}
            </button>
          )}
          {!told && result && (
            <button type="button" onClick={() => setTold(true)} className="btn btn-ghost">
              {words.tell}
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
