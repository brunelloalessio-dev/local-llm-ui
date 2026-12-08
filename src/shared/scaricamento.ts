/** The lines Ollama sends while downloading a model (/api/pull): one layer at a time. */
export type Strati = Map<string, { fatto: number; totale: number }>

/**
 * Reads one line of the download.
 *
 * @param strati Progress by layer. ! Updated in place.
 * @param riga A line of JSON.
 * @returns Whether it finished or failed; empty for progress or unreadable lines.
 */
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

/** Total progress across layers, in bytes. */
export function somma(strati: Strati): { fatto: number; totale: number } {
  let fatto = 0
  let totale = 0
  for (const strato of strati.values()) {
    fatto += strato.fatto
    totale += strato.totale
  }
  return { fatto, totale }
}

/** How much must stay free afterwards: a disk filled to the brim blocks the rest of the computer. */
const MARGINE = 1e9
/** After the model come small pieces: they must not stop it when it is nearly done. */
const TRASCURABILE = 1e8

/**
 * What to say if the rest of the download does not fit on the disk.
 *
 * @param libero Free bytes, or null when unknown.
 * @param resta Bytes still to download.
 * @returns The message in Italian; empty if it fits, or nobody knows.
 */
export function mancaSpazio(libero: number | null, resta: number): string {
  if (libero === null || resta < TRASCURABILE) return ''
  const manca = resta + MARGINE - libero
  if (manca <= 0) return ''
  // Rounded up: freeing what it says must be enough.
  const giga = (Math.ceil(manca / 1e8) / 10).toLocaleString('it')
  return `Sul disco non c’è abbastanza spazio. Libera almeno ${giga} GB e riprova.`
}

/**
 * Only with Ollama on this computer is this the disk to look at.
 *
 * @param indirizzo Ollama's URL.
 */
export function ollamaQui(indirizzo: string): boolean {
  try {
    return /^(localhost|127(\.\d+){3}|0\.0\.0\.0|\[::1\])$/.test(new URL(indirizzo).hostname)
  } catch {
    return false
  }
}
