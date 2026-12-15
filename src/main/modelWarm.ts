// Loads a model into Ollama's memory ahead of a request: before an automation, or while someone
// is writing a message. The answer that follows then starts without the wait.
import { isCloudModel } from '../shared/modelLocation'
import { MODEL_WARM_TIMEOUT_MS } from '../shared/limits'
import { ollamaKeepAlive } from '../shared/modelStay'
import type { Settings } from '../shared/types'
import { replyInProgress } from './chat'
import { modelIsLoaded, ollamaStatus } from './ollama'

/** The loads still running, by model: a second request for the same model waits for the first. */
const running = new Map<string, Promise<boolean>>()

/**
 * Sends Ollama an empty request, which only loads the model.
 * ! The same `num_ctx` and `keep_alive` as an answer: a different `num_ctx` makes Ollama load it again.
 *
 * @param settings - the server, the context size and how long the model stays
 * @param model - the model to load
 * @param timeout - how long to wait, in milliseconds
 * @returns true when Ollama answered that it is loaded
 */
export async function loadModel(settings: Settings, model: string, timeout: number): Promise<boolean> {
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  try {
    const response = await fetch(`${root}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        keep_alive: ollamaKeepAlive(settings.modelStay),
        options: { num_ctx: settings.numCtx }
      }),
      signal: AbortSignal.timeout(timeout)
    })
    return response.ok
  } catch {
    return false
  }
}

/**
 * Loads the model of a chat while its message is being written, when it is worth it: the server is
 * Ollama, the model is installed here (not a cloud one), not loaded yet, and no answer is running.
 * Asked again while a load runs, it waits for the same load.
 *
 * @param settings - the server
 * @param model - the model of the chat
 * @returns true when the model is in memory at the end; false when it was not loaded
 */
export function warmModel(settings: Settings, model: string): Promise<boolean> {
  const pending = running.get(model)
  if (pending) return pending
  if (settings.provider === 'openai' || !model || replyInProgress()) return Promise.resolve(false)
  // Kept before the first wait: the window and a phone asking together start one load, not two.
  const load = warmNow(settings, model).finally(() => running.delete(model))
  running.set(model, load)
  return load
}

/**
 * Asks Ollama how it is, then loads the model if it is worth it.
 *
 * @param settings - the server
 * @param model - the model of the chat
 * @returns true when the model is in memory at the end
 */
async function warmNow(settings: Settings, model: string): Promise<boolean> {
  const status = await ollamaStatus(settings)
  if (!status.online || !status.models.includes(model) || isCloudModel(model, status.remoti)) return false
  if (modelIsLoaded(status, model)) return true
  return loadModel(settings, model, MODEL_WARM_TIMEOUT_MS)
}
