import type { AutomationProposal } from '../../../shared/automationProposal'
import type { Attachment } from '../../../shared/types'
import { externalService } from '../../../shared/modelLocation'
import type { Conversation, OllamaStatus, PersistedState, Settings } from '../../../shared/types'
import type { ChatAlerts, ChatChoices, ChatCommands, MessageBox, OpenChat } from '../components/chat/conversation'
import type { ChatList, FooterState } from '../components/sidebar/sidebarState'
import { choiceHandlers, unsavedChat } from './chatChoices'
import type { Composer } from './useComposer'
import type { Sheet } from './sheet'

/** The reply being written, if any. */
export type Streaming = { conversationId: string; messageId: string } | null

/** What the slices read from the screen. */
type Screen = {
  state: PersistedState
  settings: Settings
  active: Conversation | null
  status: OllamaStatus | null
  streaming: Streaming
  composer: Composer
}

/**
 * The list of chats the sidebar shows.
 *
 * @param screen - the screen state
 * @returns chats, projects, the open chat and the one answering
 */
export function chatListSlice({ state, settings, streaming }: Screen): ChatList {
  return {
    conversations: state.conversations,
    notebooks: settings.quaderni,
    activeId: state.activeId,
    answeringId: streaming?.conversationId ?? null
  }
}

/**
 * The footer of the sidebar: model status and the first tries.
 *
 * @param screen - the screen state
 * @param app - the model in use, what unloads it, and how to open the settings and the tries
 * @returns the footer state
 */
export function footerSlice(
  { status }: Screen,
  app: {
    model: string
    unloading: boolean
    triesDone: number
    unload: () => void
    openSettings: () => void
    openTries: () => void
  }
): FooterState {
  return {
    status,
    model: app.model,
    unloading: app.unloading,
    onUnload: app.unload,
    onOpenSettings: app.openSettings,
    triesDone: app.triesDone,
    onFirstTries: app.openTries
  }
}

/**
 * What the chat screen shows: the open chat, whether it is busy, and the activity line.
 *
 * @param screen - the screen state
 * @param compacting - true while a summary is being written
 * @param activity - the line telling what the computer is doing
 * @returns the open chat slice
 */
export function openChatSlice(
  { state, settings, active, status, streaming, composer }: Screen,
  compacting: boolean,
  activity: string
): OpenChat {
  return {
    // Before the first message there is no chat yet: show an empty one with the choices made so far.
    conversation: active
      ? { ...active, model: active.model || state.settings.defaultModel }
      : unsavedChat(composer.idleMode, settings.defaultModel, composer.idleSearch),
    status,
    busy: streaming !== null || compacting,
    activity: compacting || (streaming && streaming.conversationId === (active?.id ?? '')) ? activity : '',
    streamingMessageId: streaming && streaming.conversationId === active?.id ? streaming.messageId : null
  }
}

/**
 * The message box: the draft, the attachments and the send and stop buttons.
 *
 * @param composer - the message being written
 * @param send - sends a message
 * @returns the message box slice
 */
export function messageBoxSlice(composer: Composer, send: Actions['send']): MessageBox {
  return {
    draft: composer.draft,
    onDraft: composer.setDraft,
    images: composer.photo,
    onImages: composer.setPhoto,
    documents: composer.documents,
    onDocuments: composer.setDocuments,
    onSend: (text) => void send(text),
    onStop: () => window.lume.stopChat()
  }
}

/** The actions the chat choices and commands call. */
type Actions = {
  mutate: (run: () => Promise<PersistedState>, follow?: boolean) => Promise<void>
  mergeSnapshot: (snapshot: PersistedState) => void
  newChat: () => Promise<void>
  setMenu: (open: boolean) => void
  setSheet: (sheet: Sheet) => void
  setAutomationSeed: (proposal: AutomationProposal) => void
  send: (text?: string, source?: PersistedState, images?: string[], attachedDocs?: Attachment[] | null) => Promise<void>
  editLast: () => Promise<void>
  retryLast: (model?: string) => Promise<void>
  decideMemory: (keep: boolean) => Promise<void>
  decideAutomation: (messageId: string, choice: 'crea' | 'no' | 'cambia') => Promise<string>
  compact: () => Promise<void>
}

/**
 * The mode, model and reasoning choices of the open chat.
 *
 * @param screen - the screen state
 * @param app - the actions it needs
 * @returns the choices slice
 */
export function choicesSlice({ active, settings, status, composer }: Screen, app: Actions, model: string): ChatChoices {
  return {
    ...choiceHandlers({
      active,
      idleSearch: composer.idleSearch,
      setIdleMode: composer.setIdleMode,
      setIdleSearch: composer.setIdleSearch,
      mutate: app.mutate,
      mergeSnapshot: app.mergeSnapshot
    }),
    think: settings.think,
    numCtx: settings.numCtx,
    external: externalService(settings, model, status?.remoti)
  }
}

/**
 * The buttons of a chat: new, edit, retry, branch, follow-up, memory, automation, compact.
 *
 * @param screen - the screen state
 * @param app - the actions it needs
 * @returns the commands slice
 */
export function commandsSlice({ active }: Screen, app: Actions): ChatCommands {
  return {
    onNew: () => void app.newChat(),
    onOpenMenu: () => app.setMenu(true),
    onEditLast: () => void app.editLast(),
    onRetryLast: (model) => void app.retryLast(model),
    onBranch: (messageId) => {
      if (active) void app.mutate(() => window.lume.diramaChat(active.id, messageId), true)
    },
    onFollowUp: (text) => void app.send(text, undefined, [], null),
    onQuote: (text) => void app.send(text, undefined, [], null),
    onMemory: (keep) => void app.decideMemory(keep),
    onAutomation: async (messageId, choice) => {
      const proposal = active?.messages.find((message) => message.id === messageId)?.automazione?.proposta
      const problem = await app.decideAutomation(messageId, choice)
      if (!problem && choice === 'cambia' && proposal) {
        app.setAutomationSeed(proposal)
        app.setSheet('automazioni')
      }
      return problem
    },
    onCompact: () => void app.compact()
  }
}

/**
 * The warnings above the message box.
 *
 * @param app - the compaction error, the notice, the hint and how to open the preparation
 * @returns the alerts slice
 */
export function alertsSlice(app: {
  compactError: string
  notice: string
  hint: string
  fix: (() => void) | undefined
}): ChatAlerts {
  return { compactError: app.compactError, warning: app.notice, hint: app.hint, onFix: app.fix }
}
