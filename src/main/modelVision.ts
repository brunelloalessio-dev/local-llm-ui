// What each Ollama model can do (see pictures, call tools), asked once to `/api/show` and remembered.
import { modelCapabilities, type Capability } from '../shared/visionText'
import type { Settings } from '../shared/types'

/** What Ollama said about each model, for the life of the app: a model does not learn to see. */
const known = new Map<string, Capability[]>()
/** When a model was last asked and the answer was unknown: not asked again for a while. */
const askedAt = new Map<string, number>()
const RETRY_AFTER_MS = 60_000

/** The cache key: the same tag on another server may be another model. */
const keyOf = (settings: Settings, model: string): string => `${settings.ollamaUrl.replace(/\/+$/, '')}|${model}`

/**
 * Asks Ollama what a model can do. Only for Ollama: an OpenAI-format server does not say.
 *
 * @param settings - where the server is
 * @param model - the model to ask about
 * @returns its capabilities, or null when they cannot be known
 */
async function capabilities(settings: Settings, model: string): Promise<Capability[] | null> {
  if (settings.provider === 'openai') return null
  const key = keyOf(settings, model)
  if (known.has(key)) return known.get(key) ?? null
  try {
    const root = settings.ollamaUrl.replace(/\/+$/, '')
    const response = await fetch(`${root}/api/show`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model }),
      signal: AbortSignal.timeout(3000)
    })
    const answer = response.ok ? modelCapabilities(await response.json()) : null
    if (answer !== null) known.set(key, answer)
    else askedAt.set(key, Date.now())
    return answer
  } catch {
    askedAt.set(key, Date.now())
    return null
  }
}

/**
 * Asks Ollama whether a model sees pictures.
 *
 * @param settings - where the server is
 * @param model - the model to ask about
 * @returns true, false, or null when it cannot be known
 */
export async function modelSees(settings: Settings, model: string): Promise<boolean | null> {
  const found = await capabilities(settings, model)
  return found ? found.includes('vision') : null
}

/**
 * The models, among those given, known to have one capability. Never waits for the server: the ones not yet
 * known are asked one after the other in the background, so the next status has them.
 * ! The status is read at the start of every reply: it must not wait for `/api/show`.
 *
 * @param settings - where the server is
 * @param models - names kept on this computer
 * @param capability - `vision` (sees pictures) or `tools` (calls tools)
 * @returns the names that have it, as far as already known
 */
export function modelsThatCan(settings: Settings, models: string[], capability: Capability): string[] {
  const unknown = models.filter((name) => {
    const key = keyOf(settings, name)
    return !known.has(key) && Date.now() - (askedAt.get(key) ?? 0) > RETRY_AFTER_MS
  })
  if (unknown.length > 0 && settings.provider !== 'openai') {
    for (const name of unknown) askedAt.set(keyOf(settings, name), Date.now())
    void (async () => {
      for (const name of unknown) await capabilities(settings, name)
    })()
  }
  return models.filter((name) => known.get(keyOf(settings, name))?.includes(capability) === true)
}
