import { useEffect, useRef, useState } from 'react'

/** How long the finger stays down before the step is approved. */
const HOLD_MS = 1000

/**
 * A button that acts only after being held for one second: on the phone a tap can be a slip, and a
 * write or a command cannot be. A bar fills while it is held; letting go early does nothing.
 *
 * @param props.label what the button says
 * @param props.onDone called once the second is over
 * @returns the button
 */
export function HoldButton({ label, onDone }: { label: string; onDone: () => void }) {
  const [holding, setHolding] = useState(false)
  const timer = useRef<number | null>(null)

  /** Stops the count without acting. */
  const release = () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
    setHolding(false)
  }
  useEffect(() => release, [])

  return (
    <button
      type="button"
      onPointerDown={(event) => {
        event.preventDefault()
        setHolding(true)
        timer.current = window.setTimeout(() => {
          release()
          onDone()
        }, HOLD_MS)
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(event) => event.preventDefault()}
      className="btn btn-solid relative select-none overflow-hidden"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-black/15"
        style={{ width: holding ? '100%' : '0%', transition: holding ? `width ${HOLD_MS}ms linear` : 'none' }}
      />
      <span className="relative">{label}</span>
    </button>
  )
}
