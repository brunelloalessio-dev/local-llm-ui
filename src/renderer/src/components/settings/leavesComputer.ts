// Whether a server address points outside this computer.

/**
 * Says whether a server address points to another machine, to warn that data leaves this computer.
 *
 * @param url server address as typed
 * @returns false if empty or local; true otherwise, also when it cannot be parsed
 * @example esceDalComputer('http://127.0.0.1:1234/v1') // false
 */
export function esceDalComputer(url: string): boolean {
  const pulito = (url || '').trim()
  if (!pulito) return false
  try {
    const host = new URL(pulito).hostname
    return host !== '127.0.0.1' && host !== 'localhost' && host !== '::1'
  } catch {
    return true
  }
}
