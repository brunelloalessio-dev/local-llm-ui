import type { ChatEvent, InProgress } from '../../shared/types'

/** Sends one event of a reply to the clients. */
export type Emit = (event: ChatEvent) => void

/** The reply being written. Later, while suggestions are prepared, it is already null. */
export let writing: (InProgress & { controller: AbortController }) | null = null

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
  if (writing?.controller === controller) writing = null
}

/**
 * Replaces `writing`: an imported binding cannot be reassigned from another module.
 *
 * @param next - the reply now being written, or null
 */
export function setWriting(next: typeof writing): void {
  writing = next
}
