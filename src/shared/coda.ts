export function leggiCoda(raw: string): { memoria: string[]; seguiti: string[] } {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end <= start) return { memoria: [], seguiti: [] }
  try {
    const data = JSON.parse(raw.slice(start, end + 1)) as { memoria?: unknown; seguiti?: unknown }
    return {
      memoria: voci(data.memoria, 2, 160),
      seguiti: voci(data.seguiti, 3, 120)
    }
  } catch {
    return { memoria: [], seguiti: [] }
  }
}

function voci(value: unknown, max: number, lettere: number): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => String(item || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, max)
    .map((item) => item.slice(0, lettere))
}
