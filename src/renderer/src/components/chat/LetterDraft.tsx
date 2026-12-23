import { useState } from 'react'
import { PenLine } from 'lucide-react'
import { LetterBlock } from './LetterBlock'

/**
 * A button under a card that opens the letter Fioca wrote from its figures, to correct and save.
 *
 * @param props.label the words on the button
 * @param props.code the «lettera» block
 * @param props.trusted false when the card has a figure Fioca found in no document
 * @returns the button, with the letter under it once pressed
 */
export function LetterDraft({ label, code, trusted }: { label: string; code: string; trusted: boolean }) {
  // Once opened it stays, hidden: closing it would lose what was corrected by hand.
  const [open, setOpen] = useState<boolean | null>(null)
  return (
    <div className="mt-2">
      <button type="button" aria-expanded={open === true} onClick={() => setOpen(!open)} className="btn btn-outline">
        <PenLine size={15} aria-hidden="true" />
        {label}
      </button>
      {open !== null && (
        <div hidden={!open}>
          <LetterBlock code={code} trusted={trusted} />
        </div>
      )}
    </div>
  )
}
