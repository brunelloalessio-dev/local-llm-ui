/**
 * The library of prompts: texts the user wrote once and wants to use again.
 * Logic only, with no Electron and no DOM: the computer saves them, the screens filter them.
 */

/** A saved prompt. */
export type SavedPrompt = {
  id: string
  /** Short name, what the list shows and the search looks at first. */
  nome: string
  /** The text that goes into the message box. */
  testo: string
}

/** How many prompts are kept at most. */
export const MAX_PROMPTS = 100
/** Longest name. */
export const PROMPT_NAME_MAX = 80
/** Longest text. */
export const PROMPT_TEXT_MAX = 8000

/** True for anything whose fields can be read. */
const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object'

/**
 * A prompt that came from disk or from the network.
 *
 * @param value Anything.
 * @returns The prompt with trimmed texts, or null if it has no id or no text, or if a text is too long.
 */
export function normalizePrompt(value: unknown): SavedPrompt | null {
  if (!isObject(value)) return null
  const { id, nome, testo } = value
  if (typeof id !== 'string' || !id || id.length > 80) return null
  if (typeof nome !== 'string' || typeof testo !== 'string') return null
  if (nome.length > PROMPT_NAME_MAX || testo.length > PROMPT_TEXT_MAX) return null
  const text = testo.trim()
  if (!text) return null
  // Without a name, the first words of the text name it.
  const name = nome.trim() || text.replace(/\s+/g, ' ').slice(0, 40)
  return { id, nome: name, testo: text }
}

/**
 * A list of prompts that came from disk or from the network.
 *
 * @param value Anything.
 * @returns The valid ones, without repeated ids, at most `MAX_PROMPTS`.
 */
export function normalizePrompts(value: unknown): SavedPrompt[] {
  const seen = new Set<string>()
  const prompts: SavedPrompt[] = []
  for (const item of Array.isArray(value) ? value : []) {
    const prompt = normalizePrompt(item)
    if (!prompt || seen.has(prompt.id)) continue
    seen.add(prompt.id)
    prompts.push(prompt)
    if (prompts.length === MAX_PROMPTS) break
  }
  return prompts
}

/**
 * The prompts that match what was typed: names that start with the words first, then names that
 * contain them, then texts that contain them. With nothing typed, all of them in the saved order.
 *
 * @param prompts The library.
 * @param query What was typed, without the slash.
 * @returns The matching prompts, best first.
 * @example filterPrompts([{ id: '1', nome: 'Riassunto', testo: 'Riassumi' }], 'ri') // the first one
 */
export function filterPrompts(prompts: SavedPrompt[], query: string): SavedPrompt[] {
  const needle = query.trim().toLocaleLowerCase('it')
  if (!needle) return prompts
  const rank = (prompt: SavedPrompt): number => {
    const name = prompt.nome.toLocaleLowerCase('it')
    if (name.startsWith(needle)) return 0
    if (name.includes(needle)) return 1
    return prompt.testo.toLocaleLowerCase('it').includes(needle) ? 2 : 3
  }
  return prompts
    .map((prompt) => ({ prompt, rank: rank(prompt) }))
    .filter((entry) => entry.rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map((entry) => entry.prompt)
}

/**
 * The words after a slash at the start of the message, if the message is just that.
 *
 * @param draft The message being written.
 * @returns What follows the slash, or null if the message does not open the library.
 * @example slashQuery('/ri') // 'ri'
 * @example slashQuery('/ri e poi') // null
 */
export function slashQuery(draft: string): string | null {
  const match = /^\/([^\s/]*)$/.exec(draft)
  return match ? match[1] : null
}
