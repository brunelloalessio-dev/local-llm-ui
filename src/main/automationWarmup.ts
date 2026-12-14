// Loads the model a little before an automation, so its answer starts on time instead of waiting for
// the model to come into memory (16 GB for the everyday one).
import { nextDueRun, type Automation } from '../shared/automations'
import { AUTOMATION_WARM_AHEAD_MS } from '../shared/limits'
import { ollamaKeepAlive } from '../shared/modelStay'
import type { OllamaStatus, Settings } from '../shared/types'
import { replyInProgress } from './chat'
import { ollamaStatus } from './ollama'
import { getAutomations, getSettings } from './store'

/** The scheduled time already warmed for: one load per run, not one per minute. */
let warmedFor = 0

/**
 * Which model to load now, if any: an automation is due within `AUTOMATION_WARM_AHEAD_MS` but not yet,
 * the server is Ollama, and the model of new chats is kept here and not in memory.
 *
 * @param automations - all of them
 * @param settings - the server and the model of new chats, which an automation uses
 * @param status - what Ollama says now
 * @param now - the current moment
 * @returns the model and the scheduled time it is for, or null
 */
export function warmTarget(
  automations: Automation[],
  settings: Settings,
  status: OllamaStatus,
  now: Date
): { model: string; planned: number } | null {
  if (settings.provider === 'openai' || !status.online || nextDueRun(automations, now)) return null
  const soon = nextDueRun(automations, new Date(now.getTime() + AUTOMATION_WARM_AHEAD_MS))
  const model = settings.defaultModel
  if (!soon || !model || status.loaded.includes(model) || status.remoti?.includes(model)) return null
  if (!status.models.includes(model)) return null
  return { model, planned: soon.previsto.getTime() }
}

/**
 * Loads the model of the next automation, when one is about to run. Errors are left out: the automation
 * itself will load the model anyway, and say what goes wrong.
 *
 * ! The same `num_ctx` and `keep_alive` as an answer: a different `num_ctx` would make Ollama load it again.
 *
 * @param now - the current moment
 */
export async function warmForNextAutomation(now = new Date()): Promise<void> {
  if (replyInProgress()) return
  const settings = getSettings()
  const automations = getAutomations()
  // Nothing about to run: no need to ask Ollama.
  if (!nextDueRun(automations, new Date(now.getTime() + AUTOMATION_WARM_AHEAD_MS))) return
  const target = warmTarget(automations, settings, await ollamaStatus(settings), now)
  if (!target || target.planned === warmedFor) return
  warmedFor = target.planned
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  await fetch(`${root}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: target.model,
      keep_alive: ollamaKeepAlive(settings.modelStay),
      options: { num_ctx: settings.numCtx }
    }),
    signal: AbortSignal.timeout(AUTOMATION_WARM_AHEAD_MS)
  }).catch(() => undefined)
}
