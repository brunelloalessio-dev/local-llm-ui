// What an error under an answer means for the person, and what they can do about it. The computer
// writes its errors in its own language, which may not be the one of the screen: every language is
// recognised, the advice is then said in the screen's.
import { LINGUE, TESTI } from './lingue/index'
import type { UseKind } from './usageStats'
export { FAILURES_IN_A_ROW } from './limits'

/** The families of errors that have different remedies. */
export type ErrorKind = 'offline' | 'timeout' | 'memory' | 'model' | 'context' | 'serverContext' | 'empty' | 'other'

/** What the card under an error offers. */
export type ErrorAction = 'retry' | 'newChat' | 'compact' | 'settings'

/** The buttons of each family, the most useful first. */
const ACTIONS: Record<ErrorKind, ErrorAction[]> = {
  offline: ['settings', 'retry'],
  timeout: ['retry', 'newChat'],
  memory: ['settings', 'newChat'],
  model: ['settings'],
  context: ['compact', 'newChat'],
  serverContext: ['retry', 'compact'],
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
  /** True when the error starts with this sentence, in any language. */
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
  if (said((e) => e.serverContext)) return 'serverContext'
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
  // The part before the opening quote of the name: the quotes of a language may change, and old chats keep theirs.
  const start = (line: string) => line.slice(0, Math.max(0, line.search(/[«“"]/))).trimEnd()
  return [errors.modelNotInstalled('x'), errors.modelNotOnServer('x')].some(
    (line) => start(line).length > 1 && text.startsWith(start(line)) && /^\s*[«“"]/.test(text.slice(start(line).length))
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

/** The kinds of request that can be told apart without reading them. */
export type RequestKind = 'photo' | 'document' | 'long' | 'web'

/** A message this long is a long request: models fail on size first. */
const LONG_REQUEST = 4000

type Turn = {
  role: string
  content?: string
  error?: string
  modello?: string
  images?: string[]
  documento?: unknown
  documenti?: unknown[]
  /** The steps shown above an answer: a search or a page read says the request used the web. */
  traces?: { name?: string }[]
}

/** Whether a step above an answer is a web search or the reading of a page. */
const isWebStep = (trace: { name?: string }): boolean => trace.name === 'web_search' || trace.name === 'fetch_page'

/**
 * What kind of request a message of the person is, when it is one that stands out.
 *
 * @param message - the message
 * @returns the kind, or null for an ordinary text
 */
function kindOf(message: Turn | undefined): RequestKind | null {
  if (!message || message.role !== 'user') return null
  if (message.images?.length) return 'photo'
  if (message.documento || message.documenti?.length) return 'document'
  return (message.content?.length ?? 0) > LONG_REQUEST ? 'long' : null
}

/**
 * The kind of a request, as the usage numbers count it: Coding first (the whole chat is), then what the
 * message carries, then the web (Web on, or a search or a page read above the answer).
 *
 * @param message - the person's message
 * @param context.coding - the chat works on a repository
 * @param context.web - Web was on for this request
 * @param context.traces - the steps above the answer, when there is one
 * @returns the kind, or null for plain text
 * @example requestKind({ role: 'user', images: ['x'] }, { coding: false, web: true }) // 'photo'
 */
export function requestKind(
  message: Turn | undefined,
  context: { coding: boolean; web: boolean; traces?: { name?: string }[] }
): UseKind | null {
  if (context.coding) return 'coding'
  return kindOf(message) ?? (context.web || context.traces?.some(isWebStep) ? 'web' : null)
}

/**
 * The kind of request that failed on the last answer and had failed before in the same chat with the
 * same model: the card then says the model struggles with that kind.
 *
 * @param messages - the messages of the chat
 * @param model - the model of the chat now
 * @returns the kind, or null when the last error is the first of its kind
 * @example sameKindFailedBefore(messages, 'gemma4') // 'photo'
 */
export function sameKindFailedBefore(messages: Turn[], model: string): RequestKind | null {
  /** The kind of the request that failed at this position, if there is one. */
  const failed = (index: number): RequestKind | null => {
    const answer = messages[index]
    if (answer?.role !== 'assistant' || !answer.error || errorKind(answer.error) === 'offline') return null
    if (answer.modello && answer.modello !== model) return null
    // * An ordinary text that went to the web is its own kind: tools fail where plain chat does not.
    return kindOf(messages[index - 1]) ?? (answer.traces?.some(isWebStep) ? 'web' : null)
  }
  const last = failed(messages.length - 1)
  if (!last) return null
  for (let index = messages.length - 3; index >= 1; index--) {
    if (failed(index) === last) return last
  }
  return null
}

/**
 * The kind of the request the last answer of a chat replied to, so «Retry with» can pick a model that does
 * not struggle with it.
 *
 * @param messages - the messages of the chat
 * @param context.coding - the chat works on a repository
 * @param context.web - Web is on in the chat
 * @returns the kind, or null for plain text or a chat without answers
 */
export function lastRequestKind(messages: Turn[], context: { coding: boolean; web: boolean }): UseKind | null {
  const answer = messages[messages.length - 1]
  if (answer?.role !== 'assistant') return null
  return requestKind(messages[messages.length - 2], { ...context, traces: answer.traces })
}
