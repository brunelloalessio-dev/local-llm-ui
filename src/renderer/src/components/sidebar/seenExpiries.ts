// «Va bene» vale per questo dispositivo: l'altro avvisa per conto suo.
const VISTE = 'lume-scadenze-viste'

export function leggiViste(): string[] {
  try {
    const lette = JSON.parse(localStorage.getItem(VISTE) || '[]') as unknown
    return Array.isArray(lette) ? lette.map(String) : []
  } catch {
    return []
  }
}

export function segnaViste(segni: string[]): void {
  localStorage.setItem(VISTE, JSON.stringify(segni))
}
