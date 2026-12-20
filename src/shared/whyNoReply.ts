/**
 * «Why does it not answer?»: from the state of Ollama (or the server) and the model of the chat, the one
 * thing that is wrong, so the card under an error can say what to do. Logic only, with no Electron and no DOM.
 */
import type { OllamaStatus } from './types'

/** What the check found: the server is off, the model is not installed, it does not fit in memory, or all is well. */
export type NoReplyCause = 'closed' | 'missing' | 'tight' | 'ok'

/**
 * Finds the first thing that is wrong, in the order a person would fix them.
 *
 * @param status - what the computer says now
 * @param model - the model of the chat
 * @returns the cause, `ok` when the server, the model and the memory look fine
 * @example whyNoReply({ online: false, models: [], loaded: [] }, 'gemma4') // 'closed'
 */
export function whyNoReply(status: OllamaStatus, model: string): NoReplyCause {
  if (!status.online) return 'closed'
  const kept = status.models.includes(model) || (status.remoti ?? []).includes(model)
  // ! An OpenAI server lists nothing it keeps in memory: only a model missing from its list counts there.
  if (!kept) return 'missing'
  const size = status.sizes?.[model]
  if (status.gestisceMemoria === false || size === undefined || status.available === undefined) return 'ok'
  return !status.loaded.includes(model) && size > status.available ? 'tight' : 'ok'
}
