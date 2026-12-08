/** A rectangle on screen. */
export type Rect = { x: number; y: number; width: number; height: number }
/** Saved position and size of the window. */
export type WindowBounds = Rect & { massimizzata?: boolean }

/** The window cannot be made smaller than this. */
export const MIN_WINDOW = { width: 920, height: 640 }

/**
 * The previous position counts only if the window can still be grabbed:
 * a screen may have been unplugged in the meantime.
 *
 * @param saved What was read from disk.
 * @param screens The areas of the screens connected now.
 * @returns The size to reopen with, or null to let the system place the window.
 */
export function windowToRestore(saved: unknown, screens: Rect[]): WindowBounds | null {
  if (!saved || typeof saved !== 'object') return null
  const { x, y, width, height, massimizzata } = saved as WindowBounds
  if (![x, y, width, height].every(Number.isFinite)) return null
  const wide = Math.max(MIN_WINDOW.width, Math.round(width))
  const tall = Math.max(MIN_WINDOW.height, Math.round(height))
  const reachable = screens.some(
    (screen) =>
      x + wide > screen.x + 100 &&
      x < screen.x + screen.width - 100 &&
      y >= screen.y - 10 &&
      y < screen.y + screen.height - 100
  )
  return reachable ? { x, y, width: wide, height: tall, massimizzata: massimizzata === true } : null
}
