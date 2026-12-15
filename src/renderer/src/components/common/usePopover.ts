import { useEffect, useRef, useState } from 'react'

/**
 * The state of a small menu or box opened by a button: it closes on a click anywhere outside it and on Escape.
 *
 * @returns whether it is open, the setter, and the ref to put on the element that holds button and box
 * @example const { open, setOpen, box } = usePopover() // <div ref={box}>…</div>
 */
export function usePopover() {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    /** Closes the popover when the event happens outside of it. */
    const away = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !box.current?.contains(event.target as Node))
        setOpen(false)
    }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', away)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', away)
    }
  }, [open])
  return { open, setOpen, box }
}
