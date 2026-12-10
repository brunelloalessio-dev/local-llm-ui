// The card an answer stops on: shows the question, waits for the click, takes the card away.
import type { McpAsk, McpChoice } from '../../shared/mcp'
import type { Conversation, UiMessage } from '../../shared/types'
import { computerTexts } from '../language'
import { waitForChoice } from '../mcp/pending'
import type { Emit } from './running'

/**
 * Asks on the answer being written and waits.
 *
 * @param context - the reply: where to send events, the chat, its answer and Stop
 * @param question - what the card says
 * @returns the choice, or null when Stop arrived meanwhile
 */
export async function askOnAnswer(
  context: { emit: Emit; conversation: Conversation; draft: UiMessage; signal: AbortSignal },
  question: Omit<McpAsk, 'id'>
): Promise<McpChoice | null> {
  const { emit, conversation, draft, signal } = context
  const ask = { id: crypto.randomUUID(), ...question }
  draft.toolAsk = ask
  emit({ type: 'ask', conversationId: conversation.id, messageId: draft.id, ask })
  emit({ type: 'activity', conversationId: conversation.id, text: computerTexts().tools.waiting })
  const choice = await waitForChoice(ask.id, signal)
  if (choice === null || signal.aborted) return null
  delete draft.toolAsk
  emit({ type: 'ask', conversationId: conversation.id, messageId: draft.id })
  return choice
}
