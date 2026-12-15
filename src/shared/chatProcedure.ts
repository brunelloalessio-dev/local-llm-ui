import { PROMPT_NAME_MAX, PROMPT_TEXT_MAX } from './limits'
import { oneLine } from './validate'

/** The most characters one step keeps: a long pasted text is not a step. */
const STEP_MAX = 500

/** The little a message needs to become a step. */
type StepSource = { role: string; content: string }

/** What a procedure made from a chat holds. */
export type ChatProcedure = { nome: string; testo: string }

/**
 * Turns what the person asked in a chat into the steps of a procedure: the requests, in order,
 * as a numbered list. The answers are left out; the model writes new ones each time.
 *
 * @param title - the title of the chat, used as the name
 * @param messages - the messages of the chat, oldest first
 * @param fallbackName - the name when the chat has no title
 * @returns the name and steps, or null when the person wrote nothing
 * @example chatProcedure('Chiusura', [{ role: 'user', content: 'Elenca le fatture' }], 'Chat')
 *   // { nome: 'Chiusura', testo: '1. Elenca le fatture' }
 */
export function chatProcedure(title: string, messages: StepSource[], fallbackName: string): ChatProcedure | null {
  const steps = messages
    .filter((message) => message.role === 'user')
    .map((message) => oneLine(message.content, STEP_MAX))
    .filter(Boolean)
  if (!steps.length) return null
  const lines: string[] = []
  let size = 0
  for (const [index, step] of steps.entries()) {
    const line = `${index + 1}. ${step}`
    // Whole steps only: a procedure cut in the middle of a sentence is worse than a shorter one.
    if (size + line.length + 1 > PROMPT_TEXT_MAX) break
    lines.push(line)
    size += line.length + 1
  }
  return { nome: oneLine(title, PROMPT_NAME_MAX) || fallbackName, testo: lines.join('\n') }
}
