export type Riquadro = { x: number; y: number; width: number; height: number }
export type MisureFinestra = Riquadro & { massimizzata?: boolean }

export const FINESTRA_MINIMA = { width: 920, height: 640 }

/**
 * La posizione di prima vale solo se la finestra si può ancora afferrare:
 * uno schermo può essere stato staccato nel frattempo.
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
