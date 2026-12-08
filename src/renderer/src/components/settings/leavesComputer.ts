// Whether a server address points outside this computer.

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
