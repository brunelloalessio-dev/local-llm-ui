import { TriangleAlert } from 'lucide-react'
import { useLanguage } from '../../language'
import { useAnswer } from './answerView'

/**
 * The line under an answer about a document that lists the numbers and dates the document does not
 * hold. Nothing while the answer is still being written.
 *
 * @returns the line, or nothing
 */
export function UncheckedNote() {
  const { shown, streaming, latest } = useAnswer()
  const { testi } = useLanguage()
  if ((streaming && latest) || !shown.unchecked?.length) return null
  return (
    <p role="status" className="mt-1 flex items-start gap-1.5 px-2 text-xs leading-5 text-amber-100/80">
      <TriangleAlert size={13} aria-hidden="true" className="mt-1 shrink-0" />
      <span className="min-w-0 break-words">{testi.chat.unchecked(shown.unchecked.join(' · '))}</span>
    </p>
  )
}
