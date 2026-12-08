/**
 * A new identifier for chats, messages and projects.
 *
 * @returns A UUID where the browser can make one, otherwise a time and random string.
 */
export function nuovoId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    // The browser has no randomUUID on plain http, as on http://lume.local.
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  }
}
