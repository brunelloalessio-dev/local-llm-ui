import { useState } from 'react'
import { useLanguage } from '../../language'

/**
 * The box that keeps the sender for the next letters, on this computer only. It is ticked while what is written
 * is what is kept; with another sender on the card (a letter for somebody else, a correction) it offers to keep that
 * one in its place. ! Nothing is replaced without a click. Unticked, it forgets.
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
          checked={kept !== null && kept === sender.trim()}
          disabled={!sender.trim()}
          onChange={(event) => void toggle(event.target.checked)}
        />
        {kept && kept !== sender.trim() ? words.replaceSender : words.keepSender}
      </label>
      {refused && <p className="text-xs text-amber-100/80">{words.notKept}</p>}
    </>
  )
}
