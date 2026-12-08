/** A rectangle on screen. */
export type Riquadro = { x: number; y: number; width: number; height: number }
/** Saved position and size of the window. */
export type MisureFinestra = Riquadro & { massimizzata?: boolean }

/** The window cannot be made smaller than this. */
export const FINESTRA_MINIMA = { width: 920, height: 640 }

/**
 * The previous position counts only if the window can still be grabbed:
 * a screen may have been unplugged in the meantime.
 *
 * @param salvata What was read from disk.
 * @param schermi The areas of the screens connected now.
 * @returns The size to reopen with, or null to let the system place the window.
 */
export function finestraDaRiaprire(salvata: unknown, schermi: Riquadro[]): MisureFinestra | null {
  if (!salvata || typeof salvata !== 'object') return null
  const { x, y, width, height, massimizzata } = salvata as MisureFinestra
  if (![x, y, width, height].every(Number.isFinite)) return null
  const larga = Math.max(FINESTRA_MINIMA.width, Math.round(width))
  const alta = Math.max(FINESTRA_MINIMA.height, Math.round(height))
  const siPrende = schermi.some(
    (schermo) =>
      x + larga > schermo.x + 100 &&
      x < schermo.x + schermo.width - 100 &&
      y >= schermo.y - 10 &&
      y < schermo.y + schermo.height - 100
  )
  return siPrende ? { x, y, width: larga, height: alta, massimizzata: massimizzata === true } : null
}
