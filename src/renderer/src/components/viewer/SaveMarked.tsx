import { Highlighter } from 'lucide-react'
import { useLanguage } from '../../language'
import { useMarking } from './marking'

/**
 * «Save a copy», on top of a PDF once it has a mark.
 *
 * @returns the button, or nothing without marks
 */
export function SaveMarked() {
  const marking = useMarking()
  const words = useLanguage().testi.marks
  if (!marking?.marks.length) return null
  const saving = marking.saved === 'saving'
  return (
    <button type="button" className="btn btn-outline gap-2" disabled={saving} onClick={() => void marking.save()}>
      <Highlighter size={15} aria-hidden="true" />
      {saving ? words.saving : words.save}
    </button>
  )
}
