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

/** Quanto deve restare libero dopo: un disco pieno fino all'orlo blocca il resto del computer. */
const MARGINE = 1e9
/** Dopo il modello arrivano pezzi piccoli: non devono fermarlo quando è quasi finito. */
const TRASCURABILE = 1e8

/** Cosa dire se quello che resta da scaricare non sta sul disco. Vuoto: ci sta, o non si sa. */
export function mancaSpazio(libero: number | null, resta: number): string {
  if (libero === null || resta < TRASCURABILE) return ''
  const manca = resta + MARGINE - libero
  if (manca <= 0) return ''
  // Per eccesso: liberando quello che dice, deve bastare.
  const giga = (Math.ceil(manca / 1e8) / 10).toLocaleString('it')
  return `Sul disco non c’è abbastanza spazio. Libera almeno ${giga} GB e riprova.`
}

/** Solo con Ollama su questo computer il disco da guardare è questo. */
export function ollamaQui(indirizzo: string): boolean {
  try {
    return /^(localhost|127(\.\d+){3}|0\.0\.0\.0|\[::1\])$/.test(new URL(indirizzo).hostname)
  } catch {
    return false
  }
}
