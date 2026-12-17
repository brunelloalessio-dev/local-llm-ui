// The message waiting for the model: written while Ollama is off, it leaves by itself when Ollama answers.
// Logic only, with no Electron and no DOM.

/** What the composer knows when it decides whether a waiting message leaves. */
export type QueuedState = {
  /** The chat the person pressed send in, or null when nothing waits. */
  waitingChat: string | null
  /** The chat open now. */
  openChat: string
  /** Whether the message can leave: the server answers and no answer is being written. */
  online: boolean
  /** Whether the box still holds something to send. */
  hasContent: boolean
}

/**
 * Decides what a waiting message does now.
 *
 * @param state - what the composer knows
 * @returns `send` when the server is back and the same chat holds the same wish, `drop` when the person
 *   changed chat or emptied the box, `wait` otherwise
 * @example queuedStep({ waitingChat: 'a', openChat: 'a', online: true, hasContent: true }) // 'send'
 */
export function queuedStep(state: QueuedState): 'send' | 'drop' | 'wait' {
  if (state.waitingChat === null) return 'wait'
  if (state.waitingChat !== state.openChat || !state.hasContent) return 'drop'
  return state.online ? 'send' : 'wait'
}
