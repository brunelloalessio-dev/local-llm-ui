import { normalizePrompt, type SavedPrompt } from '../../shared/prompts'
import { data } from './state'
import { persist } from './disk'
import { MAX_PROMPTS } from '../../shared/limits'

/**
 * The saved prompts.
 *
 * @returns the list, empty if there are none
 */
export function getPrompts(): SavedPrompt[] {
  return data.prompts ?? []
}

/**
 * Creates or changes a prompt and saves to disk. The id is already chosen.
 *
 * @param value the prompt as received
 * @returns the saved prompt; null means the text is missing or there are too many
 */
export function savePrompt(value: unknown): SavedPrompt | null {
  const incoming = normalizePrompt(value)
  const list = getPrompts()
  const exists = list.some((item) => item.id === incoming?.id)
  if (!incoming || (!exists && list.length >= MAX_PROMPTS)) return null
  data.prompts = exists ? list.map((item) => (item.id === incoming.id ? incoming : item)) : [...list, incoming]
  persist()
  return incoming
}

/**
 * Removes a prompt.
 *
 * @param id which one
 */
export function deletePrompt(id: string): void {
  data.prompts = getPrompts().filter((item) => item.id !== id)
  persist()
}
