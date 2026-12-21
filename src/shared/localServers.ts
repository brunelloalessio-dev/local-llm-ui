import { isEmbeddingModel } from './semantic'

/** A model server found running on this computer. */
export type FoundServer = {
  /** Name shown to the person: "LM Studio" or "Jan". */
  name: string
  /** Base address ending in /v1, ready for `openaiBaseUrl`. */
  url: string
  /** Names of the models the server offers. */
  models: string[]
}

/** The programs that talk the OpenAI format and the port each one opens by default. */
export const KNOWN_SERVERS: { name: string; url: string }[] = [
  { name: 'LM Studio', url: 'http://127.0.0.1:1234/v1' },
  { name: 'Jan', url: 'http://127.0.0.1:1337/v1' }
]

/**
 * Reads the names of the models one can chat with out of the answer of `GET /v1/models`. ! LM Studio always lists its
 * own embedding model too, first when no other is loaded: chosen for a chat it only gives errors (22/12/2026).
 *
 * @param body - the parsed JSON, of any shape
 * @returns the names, empty if the answer is not a model list
 * @example modelNames({ data: [{ id: 'qwen3' }] }) // ['qwen3']
 */
export function modelNames(body: unknown): string[] {
  const data = (body as { data?: unknown } | null)?.data
  if (!Array.isArray(data)) return []
  return data.flatMap((entry) => {
    const id = (entry as { id?: unknown } | null)?.id
    return typeof id === 'string' && id && !isEmbeddingModel(id) ? [id] : []
  })
}

/**
 * Picks the model to keep when switching server: the current one if the server has it, else the first.
 *
 * @param current - model set in the settings
 * @param models - models the server offers
 * @returns the name to use, or `current` if the server lists none
 */
export function modelAfterSwitch(current: string, models: string[]): string {
  if (models.length === 0 || models.includes(current)) return current
  return models[0]
}
