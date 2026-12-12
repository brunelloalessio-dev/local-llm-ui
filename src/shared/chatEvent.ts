// The events the computer sends to every screen while chats change. Part of the shared types.
import type { CodingAsk } from './coding'
import type { McpAsk } from './mcp'
import type { ReplyPlan } from './plan'
import type { Conversation, ToolTrace } from './types'

/** What the computer tells the screens while chats change. */
export type ChatEvent =
  /** An answer has started, from this device or another. */
  | { type: 'inizio'; conversation: Conversation; messageId: string }
  /** Screen side only: events were lost, the state must be read again. */
  | { type: 'risincronizza' }
  /** A device changed chats or settings: reread, without touching the answer in progress. */
  | { type: 'cambiato' }
  /** `da` and `indice` say where the piece goes: see shared/streamChunks.ts. */
  | { type: 'thinking'; conversationId: string; messageId: string; delta: string; da?: number }
  | { type: 'token'; conversationId: string; messageId: string; delta: string; da?: number }
  | { type: 'trace'; conversationId: string; messageId: string; trace: ToolTrace; indice?: number }
  | { type: 'activity'; conversationId: string; text: string }
  | { type: 'plan'; conversationId: string; messageId: string; plan: ReplyPlan }
  /** A call waits for a yes; without `ask`, it no longer does. */
  | { type: 'ask'; conversationId: string; messageId: string; ask?: McpAsk }
  /** A step of a coding chat waits for a yes; without `ask`, it no longer does. */
  | { type: 'codingAsk'; conversationId: string; messageId: string; ask?: CodingAsk }
  /** Web was switched off for the chat while its answer goes on. */
  | { type: 'webOff'; conversationId: string }
  | { type: 'done'; conversation: Conversation }
  | { type: 'coda'; conversationId: string; messageId: string; seguiti: string[]; memoria: string[]; titolo?: string }
  | {
      type: 'error'
      conversationId: string
      messageId: string
      message: string
      conversation?: Conversation
      /** The message did not leave: it can be sent again when the computer answers. */
      perso?: boolean
      /** The computer is already writing another answer: the message goes back to the box. */
      occupato?: boolean
    }
  | { type: 'aborted'; conversation: Conversation }
