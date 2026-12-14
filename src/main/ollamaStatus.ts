// What the model server offers right now: installed and loaded models, their weight and the memory
// of the computer, so a screen can say how full it is and which smaller model could take over.
import { totalmem } from 'os'
import { isEmbeddingModel } from '../shared/semantic'
import type { OllamaStatus, Settings } from '../shared/types'
import { computerTexts } from './language'
import { openAiStatus } from './openaiCompat'

/** One model in Ollama's lists: the API uses either name field, and gives bytes. */
type Listed = { name?: string; model?: string; size?: number; remote_model?: string; remote_host?: string }

/** A model's name: the API uses either field. */
const nameOf = (model: Listed): string => model.name || model.model || ''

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
    const listed = ((await tagsRes.json()) as { models?: Listed[] }).models || []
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
    const running = psRes.ok ? ((await psRes.json()) as { models?: Listed[] }).models || [] : []
    const loaded = running.flatMap((m) => [m.name, m.model].filter((v): v is string => Boolean(v)))
    const inMemory = running.reduce((sum, m) => sum + (typeof m.size === 'number' ? m.size : 0), 0)
    return {
      online: true,
      models,
      loaded,
      remoti: remote,
      gestisceMemoria: true,
      sizes,
      inMemory,
      memory: totalmem()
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
