import { CHAT_TITLE_MAX } from './limits'
import type { Conversation, PersistedState, UiMessage } from './types'
import { oneLine } from './validate'

/**
 * The temporary chat shown in the panel beside the open one: the one started with «Ask on the side»
 * from the open chat, if there is one.
 *
 * @param state - the chats on screen, null while loading
 * @param openId - the open chat
 * @returns the side chat, or null
 */
export function sideChatOf(state: PersistedState | null, openId: string | null | undefined): Conversation | null {
  if (!state || !openId) return null
  return state.conversations.find((chat) => chat.temporary && chat.continuedFrom?.id === openId) ?? null
}

/**
 * The title a side chat takes when it is kept: its first question, on one line.
 *
 * @param chat - the side chat
 * @returns the first question cut to a title, or the title it had when nothing was asked yet
 * @example keptTitle(side) // 'Che vuol dire lente?'
 */
export function keptTitle(chat: Conversation): string {
  const first = chat.messages.find((message) => message.role === 'user')
  return oneLine(first?.content, CHAT_TITLE_MAX) || chat.title
}

/** A chat opened to the side by hand; `over` is the side question that was in the panel at that moment. */
export type Beside = { id: string; over?: string }

/** What the panel shows: a question asked on the side, or an ordinary chat. */
export type PanelChat = { kind: 'aside' | 'beside'; chat: Conversation }

/**
 * What the panel beside the open chat shows. Of the two things that can be there, the last one opened wins;
 * the other comes back when that is closed.
 *
 * @param state - the chats on screen, null while loading
 * @param openId - the open chat
 * @param beside - the chat opened to the side, null for none
 * @returns the chat and its kind, or null for no panel
 */
export function panelChat(
  state: PersistedState | null,
  openId: string | null | undefined,
  beside: Beside | null
): PanelChat | null {
  const aside = sideChatOf(state, openId)
  const chat = beside && beside.id !== openId && state?.conversations.find((item) => item.id === beside.id)
  if (chat && (!aside || aside.id === beside.over)) return { kind: 'beside', chat }
  return aside && { kind: 'aside', chat: aside }
}

/**
 * Whether «Open to the side» makes sense for a chat: an ordinary one, next to another that is open.
 * A coding chat stays in its own tab, with its cards and its folder.
 *
 * @param chat - the chat of the list
 * @param openId - the open chat, if any
 * @returns true when it can go in the panel
 */
export const opensBeside = (chat: Conversation, openId: string | null): boolean =>
  openId !== null && chat.id !== openId && !chat.temporary && !chat.repoId

/**
 * Whether an answer carries a card with something to press. The cards act on the open chat, so the panel
 * offers to open the chat instead of drawing buttons that would not work.
 *
 * @param message - an answer
 * @returns true when there is one
 */
export const cardWaiting = (message: UiMessage): boolean =>
  message.plan?.state === 'proposed' ||
  message.memoria?.stato === 'proposta' ||
  CARDS.some((field) => message[field] !== undefined && message[field] !== null)

/** The fields of an answer that a card is drawn from. */
const CARDS = [
  'automazione',
  'bills',
  'bundle',
  'calendarEvent',
  'choice',
  'codeRun',
  'contract',
  'exercise',
  'listProposal',
  'minutes',
  'paper',
  'patch',
  'pdf',
  'photoTable',
  'recurring',
  'revision',
  'sheetCharts',
  'studyCards',
  'timer',
  'warranty',
  'writing'
] as const satisfies (keyof UiMessage)[]
