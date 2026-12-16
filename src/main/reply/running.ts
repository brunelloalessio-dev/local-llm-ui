import type { ChatEvent, InProgress } from '../../shared/types'
import { clearUnfinished } from './unfinished'

/** Sends one event of a reply to the clients. */
export type Emit = (event: ChatEvent) => void

/**
 * The reply being written. Later, while suggestions are prepared, it is already null. `save` writes it to
 * disk as it stands, for a Fioca that quits in the middle.
 */
export let writing: (InProgress & { controller: AbortController; save?: () => void }) | null = null

/**
 * Which reply is being written right now.
 *
 * @returns its chat and message ids, or null if none or already stopped
 */
export function replyInProgress(): InProgress | null {
  if (!writing || writing.controller.signal.aborted) return null
  return { conversationId: writing.conversationId, messageId: writing.messageId }
}

/**
 * Whether a reply is being written.
 *
 * @returns true until it ends or is stopped
 */
export function isWriting(): boolean {
  return replyInProgress() !== null
}

/**
 * Marks a reply as over. A newer reply that replaced it is left alone.
 *
 * @param controller - the one that started the reply being closed
 */
export function finishReply(controller: AbortController): void {
  if (writing?.controller !== controller) return
  const { messageId } = writing
  writing = null
  // * The answer is closed and saved: a crash from now on must not mark it as cut.
  // ! A crash in the few milliseconds between the last save and this line marks a finished answer as cut:
  // ! it then shows «Continue» it does not need. Rare enough to accept.
  clearUnfinished(messageId)
}

/**
 * Replaces `writing`: an imported binding cannot be reassigned from another module.
 *
 * @param next - the reply now being written, or null
 */
export function setWriting(next: typeof writing): void {
  writing = next
}
