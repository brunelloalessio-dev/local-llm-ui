/** The splash screen with the sparks lives in index.html: here it is removed, once there is something to show. */

/** Time for the sparks to gather and the name to appear. */
const DURATA = 2100

/**
 * Fades out and removes the splash screen, but not before its animation is over.
 * Does nothing if it is already gone, so it is safe to call more than once.
 */
export function chiudiAvvio(): void {
  const velo = document.getElementById('avvio')
  if (!velo) return
  const fermo = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // Counted from when the page started loading: a slow start waits less, or not at all.
  const manca = Math.max(0, (fermo ? 600 : DURATA) - performance.now())
  window.setTimeout(() => {
    velo.classList.add('via')
    window.setTimeout(() => velo.remove(), 400)
  }, manca)
}
