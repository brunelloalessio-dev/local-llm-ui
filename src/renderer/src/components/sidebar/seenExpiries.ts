// Dismissing the notice counts for this device only: each other device warns on its own.
const VISTE = 'lume-scadenze-viste'

/**
 * Reads which expiry notices were already dismissed here.
 *
 * @returns their marks; empty if nothing readable was saved
 */
export function leggiViste(): string[] {
  try {
    const lette = JSON.parse(localStorage.getItem(VISTE) || '[]') as unknown
    return Array.isArray(lette) ? lette.map(String) : []
  } catch {
    return []
  }
}

/**
 * Remembers the dismissed expiry notices on this device.
 *
 * @param segni marks to keep, replacing the previous ones
 */
export function segnaViste(segni: string[]): void {
  localStorage.setItem(VISTE, JSON.stringify(segni))
}
