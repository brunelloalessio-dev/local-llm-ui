import { useState } from 'react'
import { FileDiff } from 'lucide-react'
import type { CodingAction } from '../../../../shared/coding'
import { fileSteps } from '../../../../shared/codingRewind'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { ChangesSheet } from './ChangesSheet'

/**
 * The button of a coding chat's header that opens the review of every file it changed. Shown once
 * there is a change not undone.
 *
 * @param props.conversationId the coding chat
 * @param props.log its steps
 * @returns the button and, when open, the sheet; nothing without changes
 */
export function ChangesButton({ conversationId, log }: { conversationId: string; log: CodingAction[] }) {
  const words = useLanguage().testi.coding.changes
  const [open, setOpen] = useState(false)
  if (!open && fileSteps(log).size === 0) return null
  return (
    <>
      <Hint text={words.title}>
        <button
          type="button"
          aria-label={words.title}
          onClick={() => setOpen(true)}
          className="app-no-drag press grid h-9 w-9 shrink-0 place-items-center rounded-full text-white hover:bg-white/10"
        >
          <FileDiff size={17} />
        </button>
      </Hint>
      {open && <ChangesSheet conversationId={conversationId} onClose={() => setOpen(false)} />}
    </>
  )
}
