import { useEffect, useState } from 'react'
import { useLanguage } from '../../language'

/**
 * The box that keeps the sender for the next letters, on this computer only. While it is ticked, what is written is
 * what is kept, corrections too. Unticked, it forgets.
 *
 * @param props.sender name and address as written on the card
 * @param props.kept the one kept now, or null
 * @param props.onKept told what is kept now, or null
 * @returns the box
 */
export function LetterKeepSender({
  sender,
  kept,
  onKept
}: {
  sender: string
  kept: string | null
  onKept: (sender: string | null) => void
}) {
  const words = useLanguage().testi.letter
  const [refused, setRefused] = useState(false)

  // A correction is kept too, once the person stops writing.
  useEffect(() => {
    const text = sender.trim()
    if (kept === null || !text || text === kept) return
    const timer = window.setTimeout(() => {
      void window.lume.sender?.keep(text).then((done) => done && onKept(text))
    }, 600)
    return () => window.clearTimeout(timer)
  }, [sender, kept, onKept])

  /** Keeps the sender, or forgets it. */
  async function toggle(on: boolean) {
    const done = on ? await window.lume.sender?.keep(sender).catch(() => false) : undefined
    if (!on) await window.lume.sender?.forget().catch(() => undefined)
    setRefused(on && !done)
    onKept(done ? sender.trim() : null)
  }

  return (
    <>
      <label className="flex min-h-9 items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 shrink-0"
          checked={kept !== null}
          disabled={kept === null && !sender.trim()}
          onChange={(event) => void toggle(event.target.checked)}
        />
        {words.keepSender}
      </label>
      {refused && <p className="text-xs text-amber-100/80">{words.notKept}</p>}
    </>
  )
}
