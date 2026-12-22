// How a sheet from the bottom goes away: it slides down first, then whoever opened it is told.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useCloseSheet } from './closeSheet'

/** ! As long as the animation in `overlays.css`. */
const LEAVE_MS = 200

/** How long a sheet may still be there after it was closed before it is brought back. */
const BACK_MS = 300

/** Given by `DrawerSheet`: closes it with the slide. */
export const LeaveSheetContext = createContext<(() => void) | null>(null)

/** @returns what the close button of a sheet calls: with the slide where there is one, at once elsewhere */
export function useLeaveSheet(): () => void {
  const close = useCloseSheet()
  return useContext(LeaveSheetContext) ?? close
}

/**
 * Lets a sheet slide away before it is closed for good. If closing fails (a phone that lost the computer), the sheet
 * comes back: out of sight but still open it would lock the screen.
 *
 * @param onClose - closes it; what it returns is waited for
 * @returns whether it is still open, and what starts the slide
 */
export function useSlideAway(onClose: () => unknown): { open: boolean; leave: () => void } {
  const [open, setOpen] = useState(true)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  }, [onClose])
  useEffect(() => {
    if (open) return
    let gone = false
    let timer = window.setTimeout(async () => {
      try {
        await close.current()
      } catch {
        // It did not close: the sheet comes back below, and can be closed again.
      }
      if (!gone) timer = window.setTimeout(() => setOpen(true), BACK_MS)
    }, LEAVE_MS)
    return () => {
      gone = true
      window.clearTimeout(timer)
    }
  }, [open])
  return { open, leave: useCallback(() => setOpen(false), []) }
}
