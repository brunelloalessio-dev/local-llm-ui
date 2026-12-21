import { useId } from 'react'

/** A part of the letter: its name, what is in it, how many characters fit, and for more lines how many show. */
type LetterPart = { label: string; value: string; most: number; rows?: number; example?: string; gap?: string | false }

/**
 * One part of a letter, to correct: a line, or more of them. Under it, what is still missing.
 *
 * @param props.part the field
 * @param props.onChange takes what is written
 * @returns the field
 */
export function LetterField({ part, onChange }: { part: LetterPart; onChange: (value: string) => void }) {
  const gapId = useId()
  const shared = {
    className: `field w-full ${part.rows ? 'resize-y' : ''}`,
    maxLength: part.most,
    placeholder: part.example,
    value: part.value,
    'aria-describedby': part.gap ? gapId : undefined
  }
  return (
    <div className="min-w-0">
      <label className="block">
        <span className="mb-1 block text-xs text-white/70">{part.label}</span>
        {part.rows ? (
          <textarea {...shared} rows={part.rows} onChange={(event) => onChange(event.target.value)} />
        ) : (
          <input {...shared} onChange={(event) => onChange(event.target.value)} />
        )}
      </label>
      {/* Out of the label, or it would be read as part of the name of the field. */}
      {part.gap && (
        <p id={gapId} className="mt-1 text-xs text-amber-100/80">
          {part.gap}
        </p>
      )}
    </div>
  )
}
