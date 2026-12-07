export function leggiCoda(raw: string): { memoria: string[]; seguiti: string[]; titolo?: string } {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end <= start) return { memoria: [], seguiti: [] }
  try {
    const data = JSON.parse(raw.slice(start, end + 1)) as { memoria?: unknown; seguiti?: unknown; titolo?: unknown }
    const titolo = titoloPulito(data.titolo)
    return {
      memoria: voci(data.memoria, 2, 160),
      seguiti: voci(data.seguiti, 3, 120),
      ...(titolo ? { titolo } : {})
    }
  } catch {
    return { memoria: [], seguiti: [] }
  }
}

/** Senza le virgolette e il punto che i modelli aggiungono volentieri. */
function titoloPulito(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.+$/, '')
    .replace(/^(?:"(.*)"|«(.*)»|“(.*)”)$/, '$1$2$3')
    .slice(0, 60)
    .trim()
}

function voci(value: unknown, max: number, lettere: number): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => String(item || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, max)
    .map((item) => item.slice(0, lettere))
}
