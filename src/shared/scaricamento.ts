/** Le righe che Ollama manda mentre scarica un modello (/api/pull): un pezzo alla volta. */
export type Strati = Map<string, { fatto: number; totale: number }>

export function leggiRiga(strati: Strati, riga: string): { finito?: boolean; errore?: string } {
  let dati: { status?: string; digest?: string; total?: number; completed?: number; error?: string }
  try {
    dati = JSON.parse(riga) as typeof dati
  } catch {
    return {}
  }
  if (dati.error) return { errore: String(dati.error) }
  if (dati.digest && dati.total) strati.set(dati.digest, { fatto: dati.completed || 0, totale: dati.total })
  return dati.status === 'success' ? { finito: true } : {}
}

export function somma(strati: Strati): { fatto: number; totale: number } {
  let fatto = 0
  let totale = 0
  for (const strato of strati.values()) {
    fatto += strato.fatto
    totale += strato.totale
  }
  return { fatto, totale }
}
