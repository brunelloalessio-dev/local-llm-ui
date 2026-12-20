// A tool called twice with the same arguments in one answer: the second time it is not run.
// ! Seen with gemma4: a result it did not expect made it ask the same thing seven times, until the
// ! limit of rounds, five minutes and no answer. The reminder goes in the result, never in the prompt.
import type { OllamaToolCall } from '../../shared/types'
import { cutText } from '../../shared/validate'
import type { Live } from './live'

/** What the model reads instead of a second identical result. */
export const REPEATED_CALL =
  'Hai già fatto questa chiamata con gli stessi dati in questa risposta: il risultato è qui sopra. ' +
  'Non ripeterla: usa quel risultato, oppure cambia i dati, e rispondi.'

/**
 * The same value with its keys in order, so that two calls with the same arguments read the same.
 *
 * @param value - the arguments, or any part of them
 * @returns the value with sorted keys
 */
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted)
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, sorted((value as Record<string, unknown>)[key])])
    )
  return value
}

/**
 * The name of a call with its arguments.
 *
 * @param call - the tool call
 * @returns a key that two identical calls share
 */
export function callKey(call: OllamaToolCall): string {
  return `${call.function.name}\0${JSON.stringify(sorted(call.function.arguments))}`
}

/**
 * Answers a call already made in this answer with a reminder instead of running it again.
 * Not in a coding chat: there the same test or the same file read again after a change is the point.
 *
 * @param live - the reply
 * @param call - the call the model asked for
 * @returns true when the call was a repeat and has been answered
 */
export function answerRepeatedCall(live: Live, call: OllamaToolCall): boolean {
  if (live.coding) return false
  const key = callKey(call)
  if (!live.calls.has(key)) {
    live.calls.add(key)
    return false
  }
  live.conversation.transcript.push({ role: 'tool', tool_name: call.function.name, content: REPEATED_CALL })
  return true
}

/**
 * Lets a call that failed be made again: the network or a program may answer the second time.
 *
 * @param live - the reply
 * @param call - the call just run
 */
export function forgetIfFailed(live: Live, call: OllamaToolCall): void {
  const last = live.conversation.transcript.at(-1)
  if (last?.role !== 'tool') return
  // Only the start matters: an error is said at the beginning of the result.
  if (/^\{\s*"error"|^Non riuscito/.test(cutText(last.content, 40))) live.calls.delete(callKey(call))
}
