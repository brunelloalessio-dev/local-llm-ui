/** The splash screen with the sparks lives in index.html: here it is removed, once there is something to show. */

/** Time for the sparks to gather and the name to appear. */
const DURATION = 2100

/**
 * How long the splash screen still covers the page, for what animates underneath it.
 *
 * @returns milliseconds, 0 once it is gone
 */
export function splashLeft(): number {
  if (!document.getElementById('avvio')) return 0
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // Counted from when the page started loading: a slow start waits less, or not at all.
  return Math.max(0, (still ? 600 : DURATION) - performance.now())
}

/**
 * Fades out and removes the splash screen, but not before its animation is over.
 * Does nothing if it is already gone, so it is safe to call more than once.
 */
export function closeSplash(): void {
  const veil = document.getElementById('avvio')
  if (!veil) return
  const remaining = splashLeft()
  window.setTimeout(() => {
    veil.classList.add('via')
    window.setTimeout(() => veil.remove(), 400)
  }, remaining)
}
