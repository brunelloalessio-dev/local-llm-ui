import { useCallback, useMemo } from 'react'
import { waitingCount } from '../../../shared/automationGroups'
import { todayResults } from '../../../shared/today'
import { useLatest } from './useLatest'
import { eventsOf } from '../../../shared/eventList'
import type { PdfEdit } from '../../../shared/pdfCard'
import type { AutomationProposal } from '../../../shared/automationProposal'
import { externalService } from '../../../shared/modelLocation'
import type { RevisionDecision } from '../../../shared/revision'
import type { Attachment, Conversation, OllamaStatus, PersistedState, Rewrite, Settings } from '../../../shared/types'
import type { ChatAlerts, ChatChoices, ChatCommands, MessageBox, OpenChat } from '../components/chat/conversation'
import type { ChatList, FooterState } from '../components/sidebar/sidebarState'
import { choiceHandlers, unsavedChat } from './chatChoices'
import type { ChosenProcedure, Composer } from './useComposer'
import type { Sheet } from './sheet'
import type { EventPicks } from '../../../shared/calendarChoice'
import { lastRemoteModels } from './knownRemoteModels'

/** The reply being written, if any. */
type Streaming = { conversationId: string; messageId: string } | null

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
function chatListSlice({ state, settings, streaming }: Screen): ChatList {
  return {
    // The side chat in the panel beside the open chat is not a row of the list.
    conversations: state.conversations.filter((chat) => !(chat.temporary && chat.continuedFrom?.id === state.activeId)),
    notebooks: settings.quaderni,
    // An older computer does not send them.
    tagNames: settings.tagNames ?? {},
    activeId: state.activeId,
    answeringId: streaming?.conversationId ?? null,
    automationsWaiting: waitingCount(state.automazioni ?? [])
  }
}

/**
 * The footer of the sidebar: model status and the first tries.
 *
 * @param screen - the screen state
 * @param app - the model in use, what unloads it, and how to open the settings and the tries
 * @returns the footer state
 */
function footerSlice(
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
function openChatSlice(
  { state, settings, active, status, streaming, composer }: Screen,
  compacting: boolean,
  activity: string
): OpenChat {
  return {
    // Before the first message there is no chat yet: show an empty one with the choices made so far.
    conversation: active
      ? { ...active, model: active.model || state.settings.defaultModel }
      : unsavedChat(composer.idleMode, settings.defaultModel, composer.idleSearch),
    toTelegram: Boolean(active?.automationId && state.settings.telegramOn && state.settings.telegramAutomations),
    results: todayResults(state.conversations, new Date(), streaming?.conversationId),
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
function messageBoxSlice(composer: Composer, send: Actions['send']): MessageBox {
  return {
    draft: composer.draft,
    onDraft: composer.setDraft,
    images: composer.photo,
    onImages: composer.setPhoto,
    documents: composer.documents,
    onDocuments: composer.setDocuments,
    procedure: composer.procedure,
    onProcedure: composer.setProcedure,
    onSend: (text, procedure) => void send(text, undefined, undefined, undefined, procedure ?? undefined),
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
  send: (
    text?: string,
    source?: PersistedState,
    images?: string[],
    attachedDocs?: Attachment[] | null,
    chosen?: ChosenProcedure
  ) => Promise<void>
  editLast: () => Promise<void>
  retryLast: (model?: string, rewrite?: Pick<Rewrite, 'kind' | 'language'>) => Promise<void>
  decideMemory: (keep: boolean) => Promise<void>
  decideAutomation: (messageId: string, choice: 'crea' | 'no' | 'cambia') => Promise<string>
  decideEvent: (messageId: string, choice: 'aggiungi' | 'no', picked: EventPicks) => Promise<string>
  decideCode: (messageId: string, choice: 'esegui' | 'no') => Promise<string>
  decidePatch: (messageId: string, choice: 'applica' | 'annulla' | 'no') => Promise<string>
  decidePdf: (messageId: string, choice: 'salva' | 'no', edit?: PdfEdit) => Promise<string>
  decideRevision: (messageId: string, index: number, decision: RevisionDecision) => Promise<string>
  decidePlan: (messageId: string, choice: 'vai' | 'no') => Promise<boolean>
  compact: () => Promise<void>
  continueFrom: (messageId: string) => Promise<void>
}

/**
 * The mode, model and reasoning choices of the open chat.
 *
 * @param screen - the screen state
 * @param app - the actions it needs
 * @returns the choices slice
 */
function choicesSlice({ active, settings, status, composer }: Screen, app: Actions, model: string): ChatChoices {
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
    planFirst: settings.planFirst,
    numCtx: settings.numCtx,
    calendarOn: settings.calendarOn,
    remindersOn: settings.remindersOn,
    // * Before the first status of this launch, the remote models seen last time stand in.
    external: externalService(settings, model, status ? status.remoti : lastRemoteModels())
  }
}

/**
 * The buttons of a chat: new, edit, retry, branch, follow-up, memory, automation, compact.
 *
 * @param screen - the screen state
 * @param app - the actions it needs
 * @returns the commands slice
 */
function commandsSlice({ active }: Screen, app: Actions): ChatCommands {
  return {
    onNew: () => void app.newChat(),
    onNewTemporary: () => void app.mutate(() => window.lume.creaChatTemporanea(), true),
    onOpenMenu: () => app.setMenu(true),
    onEditLast: () => void app.editLast(),
    onRetryLast: (model) => void app.retryLast(model),
    onRewriteLast: (kind, language) => void app.retryLast(undefined, { kind, language }),
    onBranch: (messageId) => {
      if (active) void app.mutate(() => window.lume.diramaChat(active.id, messageId), true)
    },
    onAside: (messageId) => {
      // ! The chat stays open: the question goes beside it, in a panel or, on a narrow screen, a sheet.
      if (active) void app.mutate(() => window.lume.apriMargine(active.id, messageId))
    },
    onOpenChat: (id) => void app.mutate(() => window.lume.setActive(id), true),
    onContinue: (messageId) => void app.continueFrom(messageId),
    onFollowUp: (text) => void app.send(text, undefined, [], null),
    onWithPhotos: (text, photos) => void app.send(text, undefined, photos, null),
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
    onEvent: (messageId, choice, picked) => app.decideEvent(messageId, choice, picked),
    onCode: (messageId, choice) => app.decideCode(messageId, choice),
    onPatch: (messageId, choice) => app.decidePatch(messageId, choice),
    onPdf: (messageId, choice, edit) => app.decidePdf(messageId, choice, edit),
    onRevision: (messageId, index, decision) => app.decideRevision(messageId, index, decision),
    onPlan: (messageId, choice) => app.decidePlan(messageId, choice),
    onCompact: () => void app.compact()
  }
}

/**
 * The warnings above the message box.
 *
 * @param app - the compaction error, the notice, the hint and how to open the preparation
 * @returns the alerts slice
 */
function alertsSlice(app: {
  compactError: string
  notice: string
  hint: string
  fix: (() => void) | undefined
}): ChatAlerts {
  return { compactError: app.compactError, warning: app.notice, hint: app.hint, onFix: app.fix }
}

/** What the slices need besides the screen. One object, so the hook stays within the parameter limit. */
export type SliceInput = {
  screen: Screen
  compacting: boolean
  activity: string
  model: string
  unloading: boolean
  triesDone: number
  /** Ids of the first tries already done, joined, so a new Set with the same ids does not count. */
  triesKey: string
  unload: () => void
  openSettings: () => void
  openTries: () => void
  actions: Actions
  compactError: string
  notice: string
  hint: string
  fix: (() => void) | undefined
}

/** The slices the screen provides, each kept while what it shows stays the same. */
export type ScreenSlices = {
  list: ChatList
  footer: FooterState
  openChat: OpenChat
  messageBox: MessageBox
  choices: ChatChoices
  commands: ChatCommands
  alerts: ChatAlerts
}

/**
 * Returns the previous value while `signature` is unchanged.
 * A fresh object on every token would re-render every consumer, including each chat in the list.
 *
 * @param signature what the value shows; the text of a reply is left out on purpose
 * @param create builds the value from the screen of this render
 * @returns the value, the same one as last time when the signature matches
 */
function useKept<T>(signature: string, create: () => T): T {
  // The signature is what the slice shows. The actions it calls are not in it: they go through
  // `liveActions`, so a click always uses the latest chat even while the slice stays put.
  // oxlint-disable-next-line react/use-memo, react-hooks/exhaustive-deps -- signature lists what create reads
  return useMemo(create, [signature])
}

/**
 * The actions of this render, behind functions that never change.
 * A slice kept from an earlier render still calls these, so Send does not stay on the previous chat.
 *
 * @param live - the latest input, written on every render
 * @returns the actions
 */
function liveActions(live: { current: SliceInput | null }): Actions {
  return {
    mutate: (run, follow) => live.current?.actions.mutate(run, follow) ?? Promise.resolve(),
    mergeSnapshot: (snapshot) => live.current?.actions.mergeSnapshot(snapshot),
    newChat: () => live.current?.actions.newChat() ?? Promise.resolve(),
    setMenu: (open) => live.current?.actions.setMenu(open),
    setSheet: (sheet) => live.current?.actions.setSheet(sheet),
    setAutomationSeed: (proposal) => live.current?.actions.setAutomationSeed(proposal),
    send: (text, source, images, docs, chosen) =>
      live.current?.actions.send(text, source, images, docs, chosen) ?? Promise.resolve(),
    editLast: () => live.current?.actions.editLast() ?? Promise.resolve(),
    retryLast: (model, rewrite) => live.current?.actions.retryLast(model, rewrite) ?? Promise.resolve(),
    decideMemory: (keep) => live.current?.actions.decideMemory(keep) ?? Promise.resolve(),
    decideAutomation: (messageId, choice) =>
      live.current?.actions.decideAutomation(messageId, choice) ?? Promise.resolve(''),
    decideEvent: (messageId, choice, picked) =>
      live.current?.actions.decideEvent(messageId, choice, picked) ?? Promise.resolve(''),
    decideCode: (messageId, choice) => live.current?.actions.decideCode(messageId, choice) ?? Promise.resolve(''),
    decidePatch: (messageId, choice) => live.current?.actions.decidePatch(messageId, choice) ?? Promise.resolve(''),
    decidePdf: (messageId, choice, edit) =>
      live.current?.actions.decidePdf(messageId, choice, edit) ?? Promise.resolve(''),
    decideRevision: (messageId, index, decision) =>
      live.current?.actions.decideRevision(messageId, index, decision) ?? Promise.resolve(''),
    decidePlan: (messageId, choice) => live.current?.actions.decidePlan(messageId, choice) ?? Promise.resolve(false),
    compact: () => live.current?.actions.compact() ?? Promise.resolve(),
    continueFrom: (messageId) => live.current?.actions.continueFrom(messageId) ?? Promise.resolve()
  }
}

/**
 * What the sidebar list actually shows. The text of a message is not part of it: a token must not
 * rebuild the list.
 *
 * @param screen the screen
 * @returns a stable key
 */
function chatListKey({ state, settings, streaming }: Screen): string {
  const answering = streaming?.conversationId ?? ''
  const waiting = waitingCount(state.automazioni ?? [])
  let key = `${state.activeId ?? ''}\0${answering}\0${waiting}\0${JSON.stringify([settings.quaderni, settings.tagNames])}\0`
  for (const chat of state.conversations) {
    key += `${chat.id}\t${chat.title}\t${chat.updatedAt}\t${chat.fissata ? 1 : 0}${chat.pinOrder ?? ''}\t${chat.tag ?? ''}\t${chat.quadernoId ?? ''}\n`
  }
  return key
}

/**
 * What the footer shows, plus whether a reply is in progress: unloading is refused while one is.
 *
 * @param input the slices' input
 * @returns a stable key
 */
function footerKey(input: SliceInput): string {
  const { status, streaming } = input.screen
  return [
    status?.online ? 1 : 0,
    status?.error ?? '',
    status?.loaded.join(',') ?? '',
    status?.remoti?.join(',') ?? '',
    input.model,
    input.unloading ? 1 : 0,
    input.triesKey,
    streaming ? 1 : 0
  ].join('\0')
}

/**
 * The message box. Photos are counted by length so a picture is not copied into the key.
 *
 * @param input the slices' input
 * @returns a stable key
 */
function boxKey(input: SliceInput): string {
  const { draft, photo, documents } = input.screen.composer
  const pictures = photo.map((item) => item.length).join(',')
  const names = documents.map((document) => document.nome).join('\0')
  const procedure = input.screen.composer.procedure?.id ?? ''
  return `${input.screen.streaming ? 1 : 0}\0${draft}\0${pictures}\0${names}\0${procedure}`
}

/**
 * The choices. They follow the mode and the model, not the text being written.
 *
 * @param input the slices' input
 * @returns a stable key
 */
function choicesKey(input: SliceInput): string {
  const { active, settings, status, composer, streaming } = input.screen
  return [
    active?.id ?? '',
    active?.mode ?? composer.idleMode,
    active?.model ?? '',
    active?.webSearch ? 1 : 0,
    composer.idleMode,
    composer.idleSearch ? 1 : 0,
    settings.think ? 1 : 0,
    settings.planFirst ? 1 : 0,
    settings.numCtx,
    settings.calendarOn ? 1 : 0,
    settings.remindersOn ? 1 : 0,
    settings.provider,
    settings.ollamaUrl,
    settings.openaiBaseUrl,
    input.model,
    status?.remoti?.join(',') ?? '',
    streaming ? 1 : 0
  ].join('\0')
}

/**
 * The commands. A token does not change which message can be branched or which proposal is waiting.
 *
 * @param input the slices' input
 * @returns a stable key
 */
function commandsKey(input: SliceInput): string {
  const { active, streaming } = input.screen
  let key = `${active?.id ?? ''}\0${streaming ? 1 : 0}\0`
  for (const message of active?.messages ?? []) {
    const proposal = message.automazione
    key += `${message.id}\t${proposal?.stato ?? ''}\t${eventsOf(message)
      .map((event) => event.state)
      .join(',')}\t${message.timer?.state ?? ''}\t${message.memoria?.stato ?? ''}\t${message.seguiti?.length ?? 0}\n`
  }
  return key
}

/**
 * The warnings above the box.
 *
 * @param input the slices' input
 * @returns a stable key
 */
function alertsKey(input: SliceInput): string {
  return `${input.compactError}\0${input.notice}\0${input.hint}\0${input.fix ? 1 : 0}`
}

/**
 * The slices of the screen. Each one keeps its identity while a reply's text grows, so the chats
 * in the sidebar are not drawn again on every token. The open chat is the exception: its text changes.
 *
 * @param input the screen and the actions, or null while the chats are still loading
 * @returns the slices, or null while loading
 */
export function useScreenSlices(input: SliceInput | null): ScreenSlices | null {
  const live = useLatest(input)
  // One object for the whole life of the screen: the slices keep it, and it reads `live`.
  const app = useMemo(() => liveActions(live), [live])
  const unload = useCallback(() => live.current?.unload(), [live])
  const openSettings = useCallback(() => live.current?.openSettings(), [live])
  const openTries = useCallback(() => live.current?.openTries(), [live])
  const list = useKept(input ? chatListKey(input.screen) : '', () => (input ? chatListSlice(input.screen) : null))
  const footer = useKept(input ? footerKey(input) : '', () =>
    input
      ? footerSlice(input.screen, {
          model: input.model,
          unloading: input.unloading,
          triesDone: input.triesDone,
          unload,
          openSettings,
          openTries
        })
      : null
  )
  const messageBox = useKept(input ? boxKey(input) : '', () =>
    input ? messageBoxSlice(input.screen.composer, app.send) : null
  )
  const choices = useKept(input ? choicesKey(input) : '', () =>
    input ? choicesSlice(input.screen, app, input.model) : null
  )
  const commands = useKept(input ? commandsKey(input) : '', () => (input ? commandsSlice(input.screen, app) : null))
  const alerts = useKept(input ? alertsKey(input) : '', () =>
    input
      ? alertsSlice({ compactError: input.compactError, notice: input.notice, hint: input.hint, fix: input.fix })
      : null
  )
  // The open chat shows the text as it arrives: a new slice on every token is what the bubble needs.
  const openChat = input ? openChatSlice(input.screen, input.compacting, input.activity) : null
  if (!list || !footer || !messageBox || !choices || !commands || !alerts || !openChat) return null
  return { list, footer, openChat, messageBox, choices, commands, alerts }
}
