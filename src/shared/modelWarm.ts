/** Whether to load the model of a chat while its message is being written. */
import { isCloudModel } from './modelLocation'
import type { OllamaStatus } from './types'

/**
 * True when writing a message should start loading the model: the server keeps models in memory
 * (Ollama), it has this one installed here, and it is not loaded yet. A cloud model has nothing to load.
 *
 * @param status - what the server said last, or null when not known yet
 * @param model - the model of the chat
 * @returns whether to ask for the load
 * @example worthWarming({ online: true, models: ['m'], loaded: [], gestisceMemoria: true }, 'm') // true
 */
export function worthWarming(
  status: Pick<OllamaStatus, 'online' | 'models' | 'loaded' | 'gestisceMemoria' | 'remoti'> | null | undefined,
  model: string
): boolean {
  if (!status?.online || !model || status.gestisceMemoria === false) return false
  if (!status.models.includes(model) || isCloudModel(model, status.remoti)) return false
  return !inMemory(status, model)
}

/**
 * Whether the server says a model is in memory. Names may come with or without their tag.
 *
 * @param status - what the server said last
 * @param model - the model
 * @returns true when it is loaded
 */
export function inMemory(status: Pick<OllamaStatus, 'loaded'>, model: string): boolean {
  return status.loaded.some((name) => name === model || name.startsWith(`${model}:`) || model.startsWith(name))
}
