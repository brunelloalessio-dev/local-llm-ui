import { useState } from 'react'
import { Save } from 'lucide-react'
import { useLanguage } from '../../language'
import { SaveWorkSheet } from './SaveWorkSheet'

/**
 * The pill of a coding chat that opens «Save the work». Only the computer's window has it: the phone
 * cannot make the computer commit.
 *
 * @param props.conversationId the coding chat
 * @returns the pill and, when open, its window
 */
export function SaveWorkButton({ conversationId }: { conversationId: string }) {
  const words = useLanguage().testi.coding.saveWork
  const [open, setOpen] = useState(false)
  if (!window.lume.saveWork) return null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-outline app-no-drag shrink-0 gap-1.5 whitespace-nowrap"
      >
        <Save size={13} aria-hidden="true" />
        {words.button}
      </button>
      {open && <SaveWorkSheet conversationId={conversationId} onClose={() => setOpen(false)} />}
    </>
  )
}
