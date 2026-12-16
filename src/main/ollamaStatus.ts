// What the model server offers right now: installed and loaded models, their weight and the memory
// of the computer, so a screen can say how full it is and which smaller model could take over.
import { totalmem } from 'os'
import { isLocalOllama } from '../shared/download'
import { isEmbeddingModel } from '../shared/semantic'
import { isObject } from '../shared/validate'
import type { OllamaStatus, Settings } from '../shared/types'
import { availableMemory } from './freeMemory'
import { computerTexts } from './language'
import { modelsThatCan } from './modelVision'
import { weakModels } from './usageStats'
import { openAiStatus } from './openaiCompat'

/** One model in Ollama's lists: the API uses either name field, and gives bytes. */
type Listed = { name?: string; model?: string; size?: number; remote_model?: string; remote_host?: string }

/** A model's name: the API uses either field. */
const nameOf = (model: Listed): string => model.name || model.model || ''

/**
 * The models of an answer of Ollama, keeping only the fields of the right type: the answer is not trusted.
 *
 * @param body - the JSON of `/api/tags` or `/api/ps`
 * @returns the models, empty when the answer has another shape
 */
function listedOf(body: unknown): Listed[] {
  const models = isObject(body) && Array.isArray(body.models) ? body.models.filter(isObject) : []
  /** The value when it is a string, otherwise undefined. */
  const text = (value: unknown) => (typeof value === 'string' ? value : undefined)
  return models.map((model) => ({
    name: text(model.name),
    model: text(model.model),
    size: typeof model.size === 'number' && Number.isFinite(model.size) && model.size >= 0 ? model.size : undefined,
    remote_model: text(model.remote_model),
    remote_host: text(model.remote_host)
  }))
}

/**
 * What the model server offers right now. Never throws: problems end up in `error`.
 *
 * @param settings - chooses the server type and address
 * @returns online state, installed, loaded and remote models, with sizes and the computer's memory
 */
export async function ollamaStatus(settings: Settings): Promise<OllamaStatus> {
  if (settings.provider === 'openai') return openAiStatus(settings)
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  try {
    const [tagsRes, psRes] = await Promise.all([
      fetch(`${root}/api/tags`, { signal: AbortSignal.timeout(2500) }),
      fetch(`${root}/api/ps`, { signal: AbortSignal.timeout(2500) })
    ])
    if (!tagsRes.ok) {
      return {
        online: false,
        models: [],
        loaded: [],
        gestisceMemoria: true,
        error: computerTexts().errors.ollamaTags(tagsRes.status)
      }
    }
    const listed = listedOf(await tagsRes.json())
    // A model that only makes numbers for search is not one to chat with.
    const models = listed.map(nameOf).filter((name) => name && !isEmbeddingModel(name))
    const remote = listed
      .filter((m) => m.remote_model || m.remote_host)
      .map(nameOf)
      .filter(Boolean)
    // A cloud model is only a pointer: it has no weight here.
    const sizes = Object.fromEntries(
      listed
        .filter((m) => typeof m.size === 'number' && !m.remote_model && !m.remote_host && nameOf(m))
        .map((m) => [nameOf(m), m.size as number])
    )
    const running = psRes.ok ? listedOf(await psRes.json()) : []
    const loaded = running.flatMap((m) => [m.name, m.model].filter((v): v is string => Boolean(v)))
    const inMemory = running.reduce((sum, m) => sum + (typeof m.size === 'number' ? m.size : 0), 0)
    return {
      online: true,
      models,
      loaded,
      remoti: remote,
      gestisceMemoria: true,
      sizes,
      seeing: modelsThatCan(settings, Object.keys(sizes), 'vision'),
      tooling: modelsThatCan(settings, Object.keys(sizes), 'tools'),
      weakAt: weakModels(),
      inMemory,
      // ! Only the memory of this computer is known: with Ollama elsewhere it would be the wrong one.
      ...(isLocalOllama(root) ? { memory: totalmem(), available: await availableMemory() } : {})
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return {
      online: false,
      models: [],
      loaded: [],
      gestisceMemoria: true,
      error: /abort|timeout/i.test(message)
        ? computerTexts().errors.ollamaTimeout
        : computerTexts().errors.ollamaNotAtAddress
    }
  }
}
