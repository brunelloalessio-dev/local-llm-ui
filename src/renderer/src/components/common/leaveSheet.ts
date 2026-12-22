// How a sheet from the bottom goes away: it slides down first, then whoever opened it is told.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useCloseSheet } from './closeSheet'

/** ! As long as the animation in `overlays.css`. */
const LEAVE_MS = 200

/** Given by `DrawerSheet`: closes it with the slide. */
export const LeaveSheetContext = createContext<(() => void) | null>(null)

/** @returns what the close button of a sheet calls: with the slide where there is one, at once elsewhere */
export function useLeaveSheet(): () => void {
  const close = useCloseSheet()
  return useContext(LeaveSheetContext) ?? close
}

/**
 * Lets a sheet slide away before it is closed for good.
 *
 * @param onClose - closes it
 * @returns whether it is still open, and what starts the slide
 */
export function useSlideAway(onClose: () => void): { open: boolean; leave: () => void } {
  const [open, setOpen] = useState(true)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  }, [onClose])
  useEffect(() => {
    if (open) return
    const timer = window.setTimeout(() => close.current(), LEAVE_MS)
    return () => window.clearTimeout(timer)
  }, [open])
  return { open, leave: useCallback(() => setOpen(false), []) }
}
