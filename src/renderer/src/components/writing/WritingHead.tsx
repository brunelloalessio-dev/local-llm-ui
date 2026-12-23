import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { KEPT_NAME_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import type { Writing } from './useWriting'
import { openWriting } from './writingStore'

/**
 * Over the text: its name, to change on the spot, whether it is saved, the two files and «Close».
 *
 * @param props.writing the open text
 * @returns the row
 */
export function WritingHead({ writing }: { writing: Writing }) {
  const words = useLanguage().testi.writing
  const { name, saved, save, rename, blank } = writing
  const field = useRef<HTMLInputElement>(null)
  // The name follows the first line from outside, but never under the hands of who is writing it.
  useEffect(() => {
    if (field.current && field.current !== document.activeElement) field.current.value = name
  }, [name])
  return (
    <div className="flex items-center gap-2 px-4 py-2">
      <input
        ref={field}
        aria-label={words.name}
        defaultValue={name}
        maxLength={KEPT_NAME_MAX}
        onBlur={(event) => rename(event.target.value)}
        onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
        className="min-h-9 min-w-0 flex-1 truncate rounded-md bg-transparent text-sm font-semibold text-white outline-none focus:bg-white/5"
      />
      <span className="shrink-0 text-xs text-white/70">{saved ? words.saved : words.saving}</span>
      {window.lume.kind !== 'remote' &&
        (['docx', 'pdf'] as const).map((as) => (
          <button
            key={as}
            type="button"
            disabled={blank}
            onClick={() => void save(as)}
            className="btn btn-outline shrink-0"
          >
            {as === 'docx' ? words.word : words.pdf}
          </button>
        ))}
      <Hint text={words.close}>
        <button type="button" aria-label={words.close} onClick={() => openWriting(null)} className="btn-icon shrink-0">
          <X size={16} />
        </button>
      </Hint>
    </div>
  )
}
