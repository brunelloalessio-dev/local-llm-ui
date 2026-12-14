// What an error under an answer means for the person, and what they can do about it. The computer
// writes its errors in its own language, which may not be the one of the screen: every language is
// recognised, the advice is then said in the screen's.
import { LINGUE, TESTI } from './lingue/index'

/** The families of errors that have different remedies. */
export type ErrorKind = 'offline' | 'timeout' | 'memory' | 'model' | 'context' | 'empty' | 'other'

/** What the card under an error offers. */
export type ErrorAction = 'retry' | 'newChat' | 'compact' | 'settings'

/** The buttons of each family, the most useful first. */
const ACTIONS: Record<ErrorKind, ErrorAction[]> = {
  offline: ['settings', 'retry'],
  timeout: ['retry', 'newChat'],
  memory: ['settings', 'newChat'],
  model: ['settings'],
  context: ['compact', 'newChat'],
  empty: ['retry'],
  other: ['retry']
}

/** Words that, in any language, say the conversation no longer fits. */
const CONTEXT_WORDS = /context|contesto|too long|troppo lung|num_ctx/i

/**
 * Which family an error belongs to.
 *
 * @param error - the text written under the answer
 * @returns the family, `other` when nothing is recognised
 * @example errorKind('Ollama non risponde in tempo.') // 'timeout'
 */
export function errorKind(error: string): ErrorKind {
  const text = error.trim()
  const said = (pick: (texts: (typeof TESTI)['it']['errors']) => string) =>
    LINGUE.some((language) => {
      const known = pick(TESTI[language].errors).replace(/\.$/, '')
      return known !== '' && text.startsWith(known)
    })
  if (
    said((e) => e.ollamaDown) ||
    said((e) => e.serverSilent) ||
    said((e) => e.noServer) ||
    said((e) => e.noAddress) ||
    said((e) => e.unreachable) ||
    said((e) => e.badKey) ||
    said((e) => e.badPath)
  )
    return 'offline'
  if (said((e) => e.ollamaTimeout) || said((e) => e.serverTimeout) || said((e) => e.toolTimeout)) return 'timeout'
  if (said((e) => e.notEnoughMemory)) return 'memory'
  if (said((e) => e.modelMissing) || LINGUE.some((language) => modelLine(text, language))) return 'model'
  if (said((e) => e.noReply)) return 'empty'
  if (CONTEXT_WORDS.test(text)) return 'context'
  return 'other'
}

/**
 * Whether a line says that a model is missing, in one language.
 *
 * @param text - the error
 * @param language - the language to check
 * @returns true for «model not installed / not on this server»
 */
function modelLine(text: string, language: (typeof LINGUE)[number]): boolean {
  const errors = TESTI[language].errors
  // The part before the name of the model, up to its opening quote, whichever the language uses.
  const start = (line: string) => line.slice(0, line.search(/[«“"]/) + 1)
  return [errors.modelNotInstalled('x'), errors.modelNotOnServer('x')].some(
    (line) => start(line).length > 1 && text.startsWith(start(line))
  )
}

/**
 * The buttons for an error. On the phone the settings of the model cannot be opened, and a paused
 * answer already has «Continue», which takes the place of «Retry».
 *
 * @param kind - the family of the error
 * @param options.canFix - the settings can be opened from here
 * @param options.paused - the answer was cut by the error and can be carried on
 * @returns the buttons, possibly none
 */
export function errorActions(kind: ErrorKind, options: { canFix: boolean; paused: boolean }): ErrorAction[] {
  return ACTIONS[kind].filter(
    (action) => !(action === 'settings' && !options.canFix) && !(action === 'retry' && options.paused)
  )
}

/** Errors in a row, with the same model, after which the chat suggests a change. */
export const FAILURES_IN_A_ROW = 2

/**
 * How many of the latest answers of a chat ended in an error, one after the other, with the model
 * the chat uses now. Errors of an offline server do not count: the model is not to blame.
 *
 * @param messages - the messages of the chat
 * @param model - the model of the chat now
 * @returns the errors in a row, 0 when the last answer went well
 * @example failuresInARow([{ role: 'assistant', error: 'timeout', modello: 'm' }], 'm') // 1
 */
export function failuresInARow(messages: { role: string; error?: string; modello?: string }[], model: string): number {
  let count = 0
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index]
    if (message.role !== 'assistant') continue
    if (!message.error || (message.modello && message.modello !== model) || errorKind(message.error) === 'offline')
      break
    count += 1
  }
  return count
}
