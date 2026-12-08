// Dismissing the notice counts for this device only: each other device warns on its own.
const SEEN_KEY = 'lume-scadenze-viste'

/**
 * Reads which expiry notices were already dismissed here.
 *
 * @returns their marks; empty if nothing readable was saved
 */
export function readSeenExpiries(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]') as unknown
    return Array.isArray(saved) ? saved.map(String) : []
  } catch {
    return []
  }
}

/**
 * Remembers the dismissed expiry notices on this device.
 *
 * @param marks marks to keep, replacing the previous ones
 */
export function saveSeenExpiries(marks: string[]): void {
  localStorage.setItem(SEEN_KEY, JSON.stringify(marks))
}
