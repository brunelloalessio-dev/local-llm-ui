import { useState } from 'react'
import { useReadyFrame } from '../../app/appFrame'
import { useOpenChat } from './conversation'
import { useLanguage } from '../../language'

/**
 * Above a chat that was continued from another: where it comes from, with a button to open the
 * original (while it still exists) and the summary the model starts from. No props: it reads the open chat.
 *
 * @returns the note, or nothing for an ordinary chat
 */
export function ContinuedNote() {
  const { conversation } = useOpenChat()
  const frame = useReadyFrame()
  const labels = useLanguage().testi.chat
  const [open, setOpen] = useState(false)
  const origin = conversation?.continuedFrom
  if (!origin) return null
  const exists = frame.state.conversations.some((chat) => chat.id === origin.id)

  return (
    <section aria-label={labels.continuedRegion} className="entra mx-auto w-full max-w-[760px] shrink-0 px-4 pt-2">
      <div className="rounded-2xl border border-white/10 bg-raised px-4 py-3">
        <p className="text-sm text-white/90">{labels.continuedFrom(origin.title)}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {exists && (
            <button type="button" onClick={() => frame.sidebar.rows.onSelect(origin.id)} className="btn btn-outline">
              {labels.continuedOpen}
            </button>
          )}
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn btn-ghost">
            {labels.continuedSummary}
          </button>
        </div>
        {open && (
          <p
            tabIndex={0}
            className="selezionabile mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap text-xs leading-5 text-white/70"
          >
            {origin.summary}
          </p>
        )}
      </div>
    </section>
  )
}
