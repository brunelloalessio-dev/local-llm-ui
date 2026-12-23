import { useState } from 'react'
import { EyeOff } from 'lucide-react'
import { RedactedSheet } from './RedactedSheet'
import { useLanguage } from '../../language'
import type { Attachment } from '../../../../shared/types'

/**
 * The button of the viewer that makes a copy of the document with the personal data covered.
 *
 * @param props.doc the document
 * @returns the button, and the window with the copy while it is open
 */
export function RedactedCopy({ doc }: { doc: Attachment }) {
  const [open, setOpen] = useState(false)
  const words = useLanguage().testi.chat.redacted
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline gap-2">
        <EyeOff size={15} aria-hidden="true" />
        {words.button}
      </button>
      {open && <RedactedSheet doc={doc} onClose={() => setOpen(false)} />}
    </>
  )
}
