// When a step of a coding chat must ask, and the cards that wait for the answer.
import { MCP_ASK_MINUTES } from '../../shared/limits'
import { grantKey, type CodingChoice, type CodingStepKind } from '../../shared/coding'
import type { Conversation } from '../../shared/types'

/** What a «once per session» yes covers, by chat: every write to files, or one command line. Gone at restart. */
const sessionGrants = new Map<string, Set<string>>()

/**
 * The key of a step for the session: all the writes together, each command apart.
 *
 * @param kind - what the step does
 * @param target - the file or the command
 * @returns the key
 */
const sessionKey = (kind: CodingStepKind, target: string): string =>
  kind === 'command' ? grantKey(kind, target) : 'files'

/**
 * Whether a step must stop on a card.
 * ! A dangerous command always asks, whatever was granted before.
 *
 * @param conversation - the coding chat
 * @param kind - what the step does
 * @param target - the file or the command
 * @param dangerous - the command can destroy work or reach out
 * @returns true to ask
 */
export function mustAsk(conversation: Conversation, kind: CodingStepKind, target: string, dangerous: boolean): boolean {
  if (dangerous) return true
  if (conversation.codingAllowed?.includes(grantKey(kind, target))) return false
  const level = conversation.codingLevel ?? 'ask'
  if (level === 'chat') return false
  if (level === 'session') return !sessionGrants.get(conversation.id)?.has(sessionKey(kind, target))
  return true
}

/**
 * Keeps what a yes allows from now on: for the session at that level, and in the chat with «remember».
 *
 * @param conversation - the coding chat
 * @param kind - what the step does
 * @param target - the file or the command
 * @param choice - the answer on the card
 * @param dangerous - a dangerous command is never kept
 * @returns true if the chat changed and must be saved
 */
export function keepYes(
  conversation: Conversation,
  kind: CodingStepKind,
  target: string,
  choice: CodingChoice,
  dangerous: boolean
): boolean {
  if (choice === 'no' || dangerous) return false
  if ((conversation.codingLevel ?? 'ask') === 'session') {
    const kept = sessionGrants.get(conversation.id) ?? new Set<string>()
    kept.add(sessionKey(kind, target))
    sessionGrants.set(conversation.id, kept)
  }
  if (choice !== 'remember') return false
  const key = grantKey(kind, target)
  if (conversation.codingAllowed?.includes(key)) return false
  conversation.codingAllowed = [...(conversation.codingAllowed ?? []), key]
  return true
}

/** Forgets the session yeses of a chat, when its level changes. */
export function forgetSession(conversationId: string): void {
  sessionGrants.delete(conversationId)
}

/** An answer to a card, with who gave it. */
export type CodingAnswer = { choice: CodingChoice; by: 'computer' | 'phone' }

/** The cards waiting, by question: the chat they belong to and what ends the wait. */
const waiting = new Map<string, { conversationId: string; finish: (answer: CodingAnswer | null) => void }>()

/**
 * Waits for the answer to a card.
 *
 * @param askId - the question
 * @param conversationId - its chat: an answer for another chat is ignored
 * @param signal - Stop ends the wait
 * @returns the answer; «no» after too long; null after Stop
 */
export function waitForAnswer(
  askId: string,
  conversationId: string,
  signal: AbortSignal
): Promise<CodingAnswer | null> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve(null)
    /** Settles the pending question with the answer, or null when nobody answered. */
    const finish = (answer: CodingAnswer | null) => {
      clearTimeout(timer)
      signal.removeEventListener('abort', stop)
      waiting.delete(askId)
      resolve(answer)
    }
    /** Settles the pending question as unanswered. */
    const stop = () => finish(null)
    const timer = setTimeout(() => finish({ choice: 'no', by: 'computer' }), MCP_ASK_MINUTES * 60_000)
    signal.addEventListener('abort', stop, { once: true })
    waiting.set(askId, { conversationId, finish })
  })
}

/**
 * Answers a card. From another device only «once» or «no»: never a yes that lasts.
 *
 * @param conversationId - the chat of the card
 * @param askId - the question
 * @param choice - what was pressed; anything unknown is «no»
 * @param remote - the answer comes from another device
 * @returns true if a card was waiting for it
 */
export function answerCard(conversationId: string, askId: string, choice: unknown, remote: boolean): boolean {
  const card = waiting.get(askId)
  if (!card || card.conversationId !== conversationId) return false
  const known: CodingChoice = choice === 'once' || choice === 'remember' ? choice : 'no'
  card.finish({ choice: remote && known === 'remember' ? 'once' : known, by: remote ? 'phone' : 'computer' })
  return true
}
