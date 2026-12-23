import { useState } from 'react'
import { PenLine } from 'lucide-react'
import { LetterBlock } from './LetterBlock'

/**
 * A button under a card that opens the letter Fioca wrote from its figures, to correct and save.
 *
 * @param props.label the words on the button
 * @param props.code the «lettera» block
 * @returns the button, with the letter under it once pressed
 */
export function LetterDraft({ label, code }: { label: string; code: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mt-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn btn-outline">
        <PenLine size={15} aria-hidden="true" />
        {label}
      </button>
      {open && <LetterBlock code={code} trusted />}
    </div>
  )
}
