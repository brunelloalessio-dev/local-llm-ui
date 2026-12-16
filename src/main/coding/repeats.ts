// A small model, above all in Plan mode, may read the same file again and again until the rounds run
// out. A reading already done in this reply is answered with a short note instead, and after a few
// repeats the reply stops offering the Coding tools, so the model has to write its answer.
import type { OllamaToolCall, UiMessage } from '../../shared/types'

/** The readings that only look: the same call gives the same answer within one reply. */
const READINGS = new Set(['mappa_repo', 'leggi_albero', 'leggi_file', 'cerca_codice', 'git_leggi'])

/** Repeats after which the reply no longer offers the Coding tools. */
const REPEATS_BEFORE_ANSWER = 3

/** For each reply (its draft): the readings already done and how many were asked again. */
const seen = new WeakMap<UiMessage, { calls: Set<string>; repeats: number }>()

/** The note the model reads instead of the same result. Always the same text. */
export const REPEAT_NOTE =
  'Hai già fatto questa lettura in questa risposta: il risultato è più sopra. Non ripeterla: fai il passo successivo o scrivi la risposta.'

/**
 * Tells whether a reading was already done in this reply, and remembers it if not.
 *
 * @param draft - the reply being written
 * @param call - the call of the model
 * @returns true when the same reading, with the same arguments, came before
 * @example
 * isRepeat(draft, leggi('a.ts')) // false
 * isRepeat(draft, leggi('a.ts')) // true
 */
export function isRepeat(draft: UiMessage, call: OllamaToolCall): boolean {
  if (!READINGS.has(call.function.name)) return false
  const record = seen.get(draft) ?? { calls: new Set<string>(), repeats: 0 }
  seen.set(draft, record)
  const key = `${call.function.name} ${JSON.stringify(call.function.arguments ?? {})}`
  if (!record.calls.has(key)) {
    record.calls.add(key)
    return false
  }
  record.repeats += 1
  return true
}

/**
 * Whether this reply has asked for the same readings too many times.
 *
 * @param draft - the reply being written
 * @returns true when the Coding tools should no longer be offered
 */
export const tooManyRepeats = (draft: UiMessage): boolean => (seen.get(draft)?.repeats ?? 0) >= REPEATS_BEFORE_ANSWER
