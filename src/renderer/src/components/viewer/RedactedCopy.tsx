import { useState } from 'react'
import { EyeOff } from 'lucide-react'
import { RedactedSheet } from './RedactedSheet'
import { useLanguage } from '../../language'

/**
 * The button of the viewer that makes a copy of the document with the personal data covered.
 *
 * @param props.name the name of the document
 * @param props.text the text Fioca read from it
 * @returns the button, and the window with the copy while it is open
 */
export function RedactedCopy({ name, text }: { name: string; text: string }) {
  const [open, setOpen] = useState(false)
  const words = useLanguage().testi.chat.redacted
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline gap-2">
        <EyeOff size={15} aria-hidden="true" />
        {words.button}
      </button>
      {open && <RedactedSheet name={name} text={text} onClose={() => setOpen(false)} />}
    </>
  )
}
