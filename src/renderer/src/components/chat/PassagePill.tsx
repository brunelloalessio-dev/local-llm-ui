import { useEffect, useState } from 'react'
import { useLanguage } from '../../language'
import { markBox, PASSAGE_DONE, PASSAGE_WORKING } from './passageMarks'
import type { PassagePhase } from './usePassageRedo'

/** Room between the passage and the buttons under it, in pixels. */
const GAP = 6

/**
 * The buttons under a passage redone in place: «Riscrivo il pezzo…» while the model writes it,
 * then «Annulla» and «Va bene». It follows the passage while the chat scrolls; where the page cannot
 * mark text (Safari before 17.2), it stays in the bar above the field.
 *
 * @param props.phase what stage the redo is at; nothing is shown without one
 * @param props.onUndo puts the old answer back
 * @param props.onClose keeps the new passage and takes the buttons away
 * @returns the row of buttons, or null
 */
export function PassagePill({
  phase,
  onUndo,
  onClose
}: {
  phase: PassagePhase
  onUndo: () => void
  onClose: () => void
}) {
  const labels = useLanguage().testi.chat.passage
  const [box, setBox] = useState<DOMRect | null>(null)

  useEffect(() => {
    if (!phase) return
    let frame = 0
    /** Reads again where the passage is, once per frame at most. */
    const follow = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setBox(markBox(phase === 'working' ? PASSAGE_WORKING : PASSAGE_DONE)))
    }
    follow()
    // The chat scrolls inside its own box: listening in the capture phase hears it.
    window.addEventListener('scroll', follow, true)
    window.addEventListener('resize', follow)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', follow, true)
      window.removeEventListener('resize', follow)
    }
  }, [phase])

  if (!phase) return null
  const place = box
    ? {
        position: 'fixed' as const,
        top: box.bottom + GAP,
        left: Math.max(GAP, Math.min(box.left, window.innerWidth - 240))
      }
    : undefined
  return (
    <div
      role="status"
      aria-label={labels.label}
      style={place}
      className={`${place ? 'z-20 shadow-xl' : 'mb-2 ml-3'} flex w-fit items-center gap-2 rounded-full border border-white/10 bg-overlay p-1`}
    >
      {phase === 'working' && <span className="px-3 text-sm text-white">{labels.working}</span>}
      {phase === 'failed' && <span className="px-3 text-sm text-white">{labels.failed}</span>}
      {phase === 'done' && (
        <button type="button" onClick={onUndo} className="btn btn-ghost">
          {labels.undo}
        </button>
      )}
      {phase !== 'working' && (
        <button type="button" onClick={onClose} className="btn btn-outline">
          {phase === 'done' ? labels.keep : labels.close}
        </button>
      )}
    </div>
  )
}
