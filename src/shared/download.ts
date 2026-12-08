import { TESTI, type Testi } from './lingue/index'
/** The lines Ollama sends while downloading a model (/api/pull): one layer at a time. */
export type Layers = Map<string, { fatto: number; totale: number }>

/**
 * Reads one line of the download.
 *
 * @param layers Progress by layer. ! Updated in place.
 * @param line A line of JSON.
 * @returns Whether it finished or failed; empty for progress or unreadable lines.
 */
export function readPullLine(layers: Layers, line: string): { finito?: boolean; errore?: string } {
  let data: { status?: string; digest?: string; total?: number; completed?: number; error?: string }
  try {
    data = JSON.parse(line) as typeof data
  } catch {
    return {}
  }
  if (data.error) return { errore: String(data.error) }
  if (data.digest && data.total) layers.set(data.digest, { fatto: data.completed || 0, totale: data.total })
  return data.status === 'success' ? { finito: true } : {}
}

/** Total progress across layers, in bytes. */
export function sumLayers(layers: Layers): { fatto: number; totale: number } {
  let completed = 0
  let total = 0
  for (const layer of layers.values()) {
    completed += layer.fatto
    total += layer.totale
  }
  return { fatto: completed, totale: total }
}

/** How much must stay free afterwards: a disk filled to the brim blocks the rest of the computer. */
const DISK_MARGIN = 1e9
/** After the model come small pieces: they must not stop it when it is nearly done. */
const NEGLIGIBLE = 1e8

/**
 * What to say if the rest of the download does not fit on the disk.
 *
 * @param free Free bytes, or null when unknown.
 * @param remaining Bytes still to download.
 * @param texts Words of the language of the message.
 * @returns The message; empty if it fits, or nobody knows.
 */
export function missingSpace(free: number | null, remaining: number, texts: Testi['errors'] = TESTI.it.errors): string {
  if (free === null || remaining < NEGLIGIBLE) return ''
  const missing = remaining + DISK_MARGIN - free
  if (missing <= 0) return ''
  // Rounded up: freeing what it says must be enough.
  const gigabytes = (Math.ceil(missing / 1e8) / 10).toLocaleString(texts === TESTI.it.errors ? 'it' : 'en')
  return texts.noSpace(gigabytes)
}

/**
 * Only with Ollama on this computer is this the disk to look at.
 *
 * @param address Ollama's URL.
 */
export function isLocalOllama(address: string): boolean {
  try {
    return /^(localhost|127(\.\d+){3}|0\.0\.0\.0|\[::1\])$/.test(new URL(address).hostname)
  } catch {
    return false
  }
}
