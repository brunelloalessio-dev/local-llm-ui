import { useLanguage } from '../../language'
import { useAnswer } from './answerView'

/**
 * The line under a coding answer that said a file was changed when this turn wrote none.
 * Nothing while the answer is still being written, and nothing on an answer that did write.
 *
 * @returns the line, or nothing
 */
export function UnwrittenNote() {
  const { shown, streaming, latest } = useAnswer()
  const { testi } = useLanguage()
  if ((streaming && latest) || !shown.unwritten) return null
  return (
    <p role="status" className="mt-1 px-2 text-xs text-amber-100/80">
      {testi.coding.unwritten}
    </p>
  )
}
