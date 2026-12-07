export function nuovoId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    // Su http://lume.local il browser non offre randomUUID.
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  }
}
