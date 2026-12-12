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
  const normalized = normalizePrompt(value)
  const list = getPrompts()
  // A form opened before the model rewrote the notebook must not wipe it.
  const kept = list.find((item) => item.id === normalized?.id)?.notes
  const incoming =
    normalized?.notebook && normalized.notes === undefined && kept ? { ...normalized, notes: kept } : normalized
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

/**
 * Saves the notebook of a procedure, as the model rewrote it.
 *
 * @param id which procedure
 * @param notes the new notes, already checked
 * @returns false if the procedure is gone or keeps no notebook
 */
export function recordProcedureNotes(id: string, notes: string): boolean {
  const found = getPrompts().find((item) => item.id === id && item.procedure && item.notebook)
  if (!found) return false
  data.prompts = getPrompts().map((item) => (item === found ? { ...found, notes } : item))
  persist()
  return true
}
