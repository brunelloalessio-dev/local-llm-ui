// What the chat screen receives from the app, sliced by topic so that no component has to pass it down.
// The app provides each slice; a component takes only the ones it needs.
import { createContext, useContext, type Context } from 'react'
import type { PdfEdit } from '../../../../shared/pdfCard'
import type { RevisionDecision } from '../../../../shared/revision'
import type { Attachment, Conversation, OllamaStatus, Rewrite, UiMessage } from '../../../../shared/types'
import type { TodayResult } from '../../../../shared/today'
import type { EventPicks } from '../../../../shared/calendarChoice'

/** The open chat and what the model is doing in it. */
export type OpenChat = {
  /** The open chat; before the first message the app passes an empty one with no id. */
  conversation: Conversation | null
  /** The open chat is an automation's, and its result goes to the Telegram bot. */
  toTelegram: boolean
  /** What the automations wrote today, for the new chat. */
  results: TodayResult[]
  /** State of the model server, null while unknown. */
  status: OllamaStatus | null
  /** True while the model is working. */
  busy: boolean
  /** What it is doing, or empty. */
  activity: string
  /** Id of the answer being written, or null. */
  streamingMessageId: string | null
}

/** The message being written, and how it leaves. */
export type MessageBox = {
  draft: string
  onDraft: (value: string) => void
  /** Attached photos as data URLs, at most `MAX_PHOTOS`. */
  images: string[]
  onImages: (images: string[]) => void
  documents: Attachment[]
  onDocuments: (documents: Attachment[]) => void
  /** The procedure the next message follows, chosen from the «/» menu; null for none. */
  procedure: NonNullable<UiMessage['procedure']> | null
  onProcedure: (procedure: NonNullable<UiMessage['procedure']> | null) => void
  /** Sends the given text, or the draft; with a procedure, that message follows it. */
  onSend: (text?: string, procedure?: NonNullable<UiMessage['procedure']>) => void
  /** Stops the answer. */
  onStop: () => void
  /** The id of its field on the page, to give it the focus. Missing: the one of the open chat. */
  fieldId?: string
}

/** How the chat is answered. */
export type ChatChoices = {
  onMode: (mode: Conversation['mode']) => void
  onModel: (model: string) => void
  onWebSearch: (value: boolean) => void
  /** Whether the model reasons before answering. */
  think: boolean
  onThink: (value: boolean) => void
  /** Whether the model writes a plan and waits for a yes. */
  planFirst: boolean
  onPlanFirst: (value: boolean) => void
  /** Plan mode of a coding chat: reads and plans only, until «Go». Resolves when saved. */
  onCodingPlan: (value: boolean) => Promise<void>
  /** Context size set for the model. */
  numCtx: number
  /** The Calendar switch in Settings: on means the model may read it when Web is off. */
  calendarOn: boolean
  /** The Reminders switch in Settings: same rule as `calendarOn`. */
  remindersOn: boolean
  /** Where the questions go if they leave the computer: depends on the server and the chat's model. */
  external: string | null
}

/** What can be asked from inside the chat. */
export type ChatCommands = {
  /** Starts a new chat. */
  onNew: () => void
  /** Starts a temporary chat: it is not saved. */
  onNewTemporary: () => void
  /** Opens the list of chats (phone). */
  onOpenMenu: () => void
  /** Edits the last user message. */
  onEditLast: () => void
  /** Redoes the last answer. */
  onRetryLast: (model?: string) => void
  /** Redoes the last answer shorter, simpler or in another language. */
  onRewriteLast: (kind: Rewrite['kind'], language?: string) => void
  /** Copies the chat up to the given answer into a new chat. */
  onBranch: (messageId: string) => void
  /** Opens a temporary chat that asks about this answer, leaving the chat as it is. */
  onAside: (messageId: string) => void
  /** Sends some words with photos of their own: the next step of a guide, a paper. Nothing of what is in the box. */
  onWithPhotos: (text: string, photos: string[]) => void
  /** Summarises the chat up to the given message and opens a new chat that starts from the summary. */
  onContinue: (messageId: string) => void
  /** Opens another chat. */
  onOpenChat: (id: string) => void
  /** Sends a suggested follow-up. */
  onFollowUp: (text: string) => void
  /** Sends a question about a selected passage. */
  onQuote: (text: string) => void
  /** Keeps (true) or discards the proposed notes. */
  onMemory: (keep: boolean) => void
  /** Answers the card of a proposed automation. Gives back what went wrong, empty if nothing. */
  onAutomation: (messageId: string, choice: 'crea' | 'no' | 'cambia') => Promise<string>
  /** Answers the card of a proposed Calendar event. Gives back what went wrong, empty if nothing. */
  onEvent: (messageId: string, choice: 'aggiungi' | 'no', picked: EventPicks) => Promise<string>
  /** Answers the card of a proposed script. Gives back what went wrong, empty if nothing. */
  onCode: (messageId: string, choice: 'esegui' | 'no') => Promise<string>
  /** Answers the card of proposed changes to files. Gives back what went wrong, empty if nothing. */
  onPatch: (messageId: string, choice: 'applica' | 'annulla' | 'no') => Promise<string>
  /** Saves the PDF of a card, or drops it. Gives back what went wrong, empty if nothing. */
  onPdf: (messageId: string, choice: 'salva' | 'no', edit?: PdfEdit) => Promise<string>
  /** Decides a change of a revised text (index -1: all of them). Gives back what went wrong, empty if nothing. */
  onRevision: (messageId: string, index: number, decision: RevisionDecision) => Promise<string>
  /** Answers a plan that waits for a yes. */
  onPlan: (messageId: string, choice: 'vai' | 'no') => Promise<boolean>
  /** Shortens the context. */
  onCompact: () => void
}

/** What the app has to tell about the chat. */
export type ChatAlerts = {
  /** Why shortening the context failed, or empty. */
  compactError: string
  /** Warning about the answer in progress. */
  warning?: string
  /** What to do now, during one of the first tries. */
  hint?: string
  /** Only on the computer: opens the setup checklist. */
  onFix?: () => void
}

export const OpenChatContext = createContext<OpenChat | null>(null)
export const MessageBoxContext = createContext<MessageBox | null>(null)
export const ChatChoicesContext = createContext<ChatChoices | null>(null)
export const ChatCommandsContext = createContext<ChatCommands | null>(null)
export const ChatAlertsContext = createContext<ChatAlerts | null>(null)

/**
 * Reads a context that must have been provided.
 *
 * @param context one of the contexts of the chat or of the sidebar
 * @returns its value
 */
export function useProvided<T>(context: Context<T | null>): T {
  const value = useContext(context)
  if (value === null) throw new Error('A component is outside its context.')
  return value
}

/** @returns the open chat and what the model is doing */
export const useOpenChat = () => useProvided(OpenChatContext)
/** @returns the message being written */
export const useMessageBox = () => useProvided(MessageBoxContext)
/** @returns mode, model, web search and the like */
export const useChatChoices = () => useProvided(ChatChoicesContext)
/** @returns what can be asked from inside the chat */
export const useChatCommands = () => useProvided(ChatCommandsContext)
/** @returns warnings, hints and errors */
export const useChatAlerts = () => useProvided(ChatAlertsContext)
