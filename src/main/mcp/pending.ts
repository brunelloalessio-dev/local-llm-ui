// The calls waiting for the user's yes, by question.
import { MCP_ASK_MINUTES } from '../../shared/limits'
import type { McpChoice } from '../../shared/mcp'

const waiting = new Map<string, (choice: McpChoice) => void>()

/**
 * Waits for the click on the card.
 *
 * @param askId the question on the card
 * @param signal Stop ends the wait
 * @returns the choice; «no» after too long; null after Stop
 */
export function waitForChoice(askId: string, signal: AbortSignal): Promise<McpChoice | null> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve(null)
    /** Settles the pending card with the choice, or null when it was dismissed. */
    const finish = (choice: McpChoice | null) => {
      clearTimeout(timer)
      signal.removeEventListener('abort', stop)
      waiting.delete(askId)
      resolve(choice)
    }
    /** Settles the pending card as dismissed. */
    const stop = () => finish(null)
    const timer = setTimeout(() => finish('no'), MCP_ASK_MINUTES * 60_000)
    signal.addEventListener('abort', stop, { once: true })
    waiting.set(askId, finish)
  })
}

/**
 * The click on the card. A second click, or one for a card no longer waiting, does nothing.
 *
 * @param askId the question on the card
 * @param choice what the user pressed; anything unknown counts as «no»
 */
export function choose(askId: unknown, choice: unknown): void {
  waiting.get(String(askId))?.(choice === 'once' || choice === 'always' || choice === 'offline' ? choice : 'no')
}
