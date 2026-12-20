import { useEffect, useRef, useState, type RefObject } from 'react'
import { useLatest } from '../../app/useLatest'

/**
 * Follows a finger on the sheet handle: the sheet moves down, and a long drag closes it.
 *
 * @param onClose - closes the sheet
 * @returns the form to attach, how far it has been pulled and whether a finger is down
 */
export function useSheetDrag(onClose: () => void): {
  panel: RefObject<HTMLFormElement | null>
  pull: number
  dragging: boolean
} {
  const [pull, setPull] = useState(0)
  const [dragging, setDragging] = useState(false)
  const panel = useRef<HTMLFormElement>(null)
  // Kept in a ref so the touch listeners, added once, always call the latest onClose.
  const closeRef = useLatest(onClose)

  // Native listeners: touchmove must not be passive, to stop the page from scrolling while dragging.
  useEffect(() => {
    const handle = panel.current?.querySelector('.sheet-handle')
    if (!handle) return
    return bindSheetDrag(handle, closeRef, setPull, setDragging)
  }, [closeRef])

  return { panel, pull, dragging }
}

/**
 * Listens to the finger on the handle.
 *
 * @param handle - the strip at the top of the sheet
 * @param closeRef - the latest close function
 * @param setPull - how far the sheet has moved down
 * @param setDragging - whether a finger is down
 * @returns how to stop listening
 */
function bindSheetDrag(
  handle: Element,
  closeRef: { current: () => void },
  setPull: (pull: number) => void,
  setDragging: (dragging: boolean) => void
): () => void {
  let startY = 0
  let active = false
  let last = 0
  /** Remembers where the finger touched the handle. @param event touchstart event */
  const down = (event: Event) => {
    const touch = (event as TouchEvent).touches[0]
    if (!touch) return
    startY = touch.clientY
    active = true
    last = 0
  }
  /** Moves the sheet down with the finger, never up. @param event touchmove event */
  const move = (event: Event) => {
    if (!active) return
    const touch = (event as TouchEvent).touches[0]
    if (!touch) return
    const dy = Math.max(0, touch.clientY - startY)
    if (dy > 4) event.preventDefault()
    last = dy
    setPull(dy)
    setDragging(true)
  }
  /** Closes the sheet if it was dragged far enough, otherwise puts it back. */
  const up = () => {
    if (!active) return
    active = false
    setDragging(false)
    if (last > 90) closeRef.current()
    // Closing may ask first and stay open: the sheet goes back up either way.
    setPull(0)
  }
  handle.addEventListener('touchstart', down, { passive: true })
  handle.addEventListener('touchmove', move, { passive: false })
  handle.addEventListener('touchend', up)
  handle.addEventListener('touchcancel', up)
  return () => {
    handle.removeEventListener('touchstart', down)
    handle.removeEventListener('touchmove', move)
    handle.removeEventListener('touchend', up)
    handle.removeEventListener('touchcancel', up)
  }
}
