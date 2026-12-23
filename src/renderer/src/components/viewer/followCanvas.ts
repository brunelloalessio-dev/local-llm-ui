/**
 * Keeps something laid over a drawn page in its place.
 *
 * ! The box around the page is watched too: a bar that opens under it can move the page without changing its size, and
 * the words and the marks would stay where the page was.
 *
 * @param drawn - where the page is drawn
 * @param lay - puts the thing over it; called at once and at every change
 * @returns stops following
 */
export function followCanvas(drawn: HTMLCanvasElement, lay: () => void): () => void {
  const watch = new ResizeObserver(lay)
  watch.observe(drawn)
  if (drawn.parentElement) watch.observe(drawn.parentElement)
  lay()
  return () => watch.disconnect()
}
