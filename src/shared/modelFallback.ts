// Which smaller model can take over after a model fails again and again in a chat, and how full the
// memory is. Logic only, with no Electron and no DOM.
import { formatSize } from './modelSize'
import { isInstalled } from './recommendedModel'
import type { OllamaStatus } from './types'
import type { UseKind } from './usageStats'

/** A smaller model must weigh at most this share of the one that fails, or it would fail the same way. */
const SMALLER_SHARE = 0.8

/**
 * The model to suggest when the chat's model keeps failing: one kept here and smaller, the one already in
 * memory first (no wait to load it), otherwise the largest of the smaller ones, which answers best.
 * Coding models are left out of ordinary chats: they write code better than they chat. With the kind of the
 * request that failed, the choice is narrower: models that failed on that kind here lately are left out, and
 * for photos or the web the ones Ollama says can see or call tools come first.
 *
 * @param status - what the server offers, with the sizes, the capabilities and the recent failures
 * @param current - the model that fails
 * @param coding - the chat works on a repository
 * @param need - the kind of request that failed, null for plain text
 * @returns the name, or null when there is none
 * @example smallerModel(status, 'gemma4:26b', false, null) // 'qwen3.5:9b'
 */
export function smallerModel(
  status: OllamaStatus | null,
  current: string,
  coding: boolean,
  need: UseKind | null = null
): string | null {
  const sizes = status?.sizes
  if (!status?.online || status.gestisceMemoria === false || !sizes) return null
  const own = Object.entries(sizes).find(([name]) => isInstalled([name], current))?.[1]
  if (!own) return null
  const weak = (need && status.weakAt?.[need]) || []
  const candidates = status.models
    .filter((name) => !isInstalled([name], current) && !status.remoti?.includes(name))
    .filter((name) => coding || !/coder|code\b/i.test(name))
    .filter((name) => (sizes[name] ?? Infinity) <= own * SMALLER_SHARE)
    .filter((name) => !isInstalled(weak, name))
    .sort((a, b) => sizes[b] - sizes[a])
  // A model that does not see would only get the text Vision reads; one that does not call tools cannot search.
  const able = need === 'photo' ? status.seeing : need === 'web' ? status.tooling : undefined
  const pool =
    able && candidates.some((name) => able.includes(name))
      ? candidates.filter((name) => able.includes(name))
      : candidates
  return pool.find((name) => status.loaded.includes(name)) ?? pool[0] ?? null
}

/**
 * How full the memory is with the loaded models, for the line in the settings.
 *
 * @param status - what the server offers
 * @returns bytes used and of the computer, or null when they are not known
 */
export function memoryUse(status: OllamaStatus | null): { used: number; total: number } | null {
  if (!status?.online || status.gestisceMemoria === false || !status.memory) return null
  // * The computer's memory as its maker writes it (24 GB is counted in 1024s), so it reads like the box says.
  return { used: status.inMemory ?? 0, total: (status.memory / 1024 ** 3) * 1e9 }
}

/**
 * The computer's memory in words: a whole number without its «,0».
 *
 * @param bytes - from `memoryUse`
 * @param decimal - the decimal separator of the language
 * @returns for example «24 GB»
 */
export const totalLabel = (bytes: number, decimal: string): string =>
  formatSize(bytes, decimal).replace(/[.,]0 GB$/, ' GB')
