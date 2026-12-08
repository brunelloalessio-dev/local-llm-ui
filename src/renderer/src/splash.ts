/** The splash screen with the sparks lives in index.html: here it is removed, once there is something to show. */

/** Time for the sparks to gather and the name to appear. */
const DURATION = 2100

/**
 * Fades out and removes the splash screen, but not before its animation is over.
 * Does nothing if it is already gone, so it is safe to call more than once.
 */
export function closeSplash(): void {
  const veil = document.getElementById('avvio')
  if (!veil) return
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // Counted from when the page started loading: a slow start waits less, or not at all.
  const remaining = Math.max(0, (still ? 600 : DURATION) - performance.now())
  window.setTimeout(() => {
    veil.classList.add('via')
    window.setTimeout(() => veil.remove(), 400)
  }, remaining)
}
