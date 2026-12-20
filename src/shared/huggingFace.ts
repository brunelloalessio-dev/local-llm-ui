import { HUB_RESULTS_MAX } from './limits'
import { validModelName } from './modelCatalog'
import { bytesForBillions, estimatedBytes } from './modelSize'
import { isObject, isText } from './validate'

/** A model found on Hugging Face, ready to be downloaded by Ollama. */
export type HubModel = {
  /** What Ollama is asked for, such as `hf.co/org/repo`. */
  name: string
  /** A guess of the download size, or null when nothing says it. */
  bytes: number | null
}

/**
 * Reads the answer of Hugging Face's model search. Only repositories tagged `gguf`, with a name Ollama
 * accepts, are kept. The size is a guess from the parameter count, or from the name.
 * ! Anything can come back from the network: every field is checked.
 *
 * @param value - the parsed JSON of the answer
 * @returns at most `HUB_RESULTS_MAX` models, in the order given
 * @example readHubResults([{ id: 'a/b-8B-GGUF', tags: ['gguf'], gguf: { total: 8e9 } }])
 *   // [{ name: 'hf.co/a/b-8B-GGUF', bytes: 4_800_000_000 }]
 */
export function readHubResults(value: unknown): HubModel[] {
  if (!Array.isArray(value)) return []
  const found: HubModel[] = []
  for (const entry of value) {
    if (!isObject(entry) || !isText(entry.id) || !Array.isArray(entry.tags) || !entry.tags.includes('gguf')) continue
    const name = `hf.co/${entry.id}`
    if (!validModelName(name)) continue
    const total = isObject(entry.gguf) && Number.isFinite(entry.gguf.total) ? (entry.gguf.total as number) / 1e9 : null
    found.push({ name, bytes: bytesForBillions(total) ?? estimatedBytes(entry.id) })
    if (found.length >= HUB_RESULTS_MAX) break
  }
  return found
}
