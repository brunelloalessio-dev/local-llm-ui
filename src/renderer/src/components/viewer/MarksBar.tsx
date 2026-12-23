import { Trash2, X } from 'lucide-react'
import { PDF_NOTE_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { useMarking } from './marking'

/**
 * Under the page: the note of the mark that is open, otherwise how many marks there are and whether a copy was saved.
 *
 * @returns the line, or nothing without marks
 */
export function MarksBar() {
  const marking = useMarking()
  const words = useLanguage().testi.marks
  if (!marking) return null
  const { marks, picked, pick, saved } = marking

  if (picked && 'inFile' in picked)
    return (
      <div className="flex items-center gap-2 border-t border-white/10 px-4 py-2">
        <p className="mx-auto max-h-32 min-w-0 max-w-2xl flex-1 overflow-y-auto whitespace-pre-wrap text-sm">
          {picked.inFile}
        </p>
        <Hint text={words.closeNote}>
          <button type="button" className="btn-icon" aria-label={words.closeNote} onClick={() => pick(null)}>
            <X size={16} aria-hidden="true" />
          </button>
        </Hint>
      </div>
    )

  const own = picked && marks.find((mark) => mark.id === picked.id)
  if (own)
    return (
      <form
        className="border-t border-white/10 px-4 py-2"
        onSubmit={(event) => {
          event.preventDefault()
          pick(null)
        }}
      >
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <input
            key={own.id}
            autoFocus
            value={own.note ?? ''}
            maxLength={PDF_NOTE_MAX}
            onChange={(event) => marking.setNote(own.id, event.target.value)}
            placeholder={words.notePlaceholder}
            aria-label={words.notePlaceholder}
            className="field min-w-0 flex-1"
          />
          <Hint text={words.remove}>
            <button type="button" className="btn-icon" aria-label={words.remove} onClick={() => marking.remove(own.id)}>
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </Hint>
          <button type="submit" className="btn btn-outline">
            {words.noteDone}
          </button>
        </div>
      </form>
    )

  const done = saved && saved !== 'saving' ? saved : null
  const outcome =
    done?.problem ?? (done?.savedAs === undefined ? '' : done.savedAs ? words.saved(done.savedAs) : words.downloaded)
  if (!marks.length) return null
  return (
    <p role="status" className="px-4 py-2 text-center text-xs text-white/70">
      {words.count(marks.length, marks.filter((mark) => mark.note).length)} · {outcome || words.notSaved}
      {done?.signed && ` ${words.signed}`}
    </p>
  )
}
