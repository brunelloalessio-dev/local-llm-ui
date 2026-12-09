import { useEffect, useRef, useState } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { normalizeNotebooks, projectsOf } from '../../shared/notebooks'
import { stayOn } from '../../shared/keepActiveChat'
import { externalService } from '../../shared/modelLocation'
import { linguaDa, TESTI } from '../../shared/lingue/index'
import { needsWarning, expiringChats } from '../../shared/retention'
import type { Attachment, Mode, OllamaStatus, PersistedState, Settings } from '../../shared/types'
import { AppSheets } from './app/AppSheets'
import { choiceHandlers, unsavedChat } from './app/chatChoices'
import type { SentMessage } from './app/conversationState'
import {
  ChangesContext,
  OverlaysContext,
  SheetActionsContext,
  SheetDataContext,
  type Changes,
  type SheetActions,
  type SheetData
} from './app/sheetState'
import { useChatActions } from './app/useChatActions'
import { useConnection } from './app/useConnection'
import { useOverlays } from './app/useOverlays'
import { useReplyEvents } from './app/useReplyEvents'
import { sidebarHandlers } from './app/sidebarSlices'
import { useSend } from './app/useSend'
import { useSwipeMenu } from './app/useSwipeMenu'
import { PageUpdater } from './components/phone/PageUpdater'
import { ExpiryNotice } from './components/sidebar/ExpiryNotice'
import { readSeenExpiries } from './components/sidebar/seenExpiries'
import { ServerUnreachable } from './components/onboarding/ServerUnreachable'
import { ChatPane } from './components/chat/ChatPane'
import {
  ChatAlertsContext,
  ChatChoicesContext,
  ChatCommandsContext,
  MessageBoxContext,
  OpenChatContext,
  type ChatAlerts,
  type ChatChoices,
  type ChatCommands,
  type MessageBox,
  type OpenChat
} from './components/chat/conversation'
import { useFirstTries } from './components/onboarding/FirstTries'
import { closeSplash } from './splash'
import { LanguageContext } from './language'
import { PromptsContext } from './components/prompts/promptsState'
import { promptsHandlers } from './app/promptsHandlers'
import { Sidebar } from './components/sidebar/Sidebar'
import {
  ChatListContext,
  ExpiryContext,
  FooterContext,
  RowCommandsContext,
  SidebarCommandsContext,
  type ChatList,
  type Expiry,
  type FooterState
} from './components/sidebar/sidebarState'

/**
 * The whole screen once access is settled: the sidebar, the chat and what opens over them.
 * It holds the state shared by those parts; the logic lives in the hooks of `app/`.
 * With no props. Shows a waiting line while loading, and `ServerUnreachable` if a browser loses the computer.
 */
export default function App() {
  const [state, setState] = useState<PersistedState | null>(null)
  const [status, setStatus] = useState<OllamaStatus | null>(null)
  const overlays = useOverlays(state, setStatus)
  const { setSheet, setSettingsOpen, setProjectId, settingsRef } = overlays
  const [seenExpiries, setSeenExpiries] = useState(readSeenExpiries)
  const [hint, setHint] = useState('')
  const [draft, setDraft] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [documents, setDocuments] = useState<Attachment[]>([])
  // A message is waiting for the computer to come back.
  const [waiting, setWaiting] = useState(false)
  const [pendingSearch, setPendingSearch] = useState('')
  // Mode and web search chosen before the chat exists.
  const [idleMode, setIdleMode] = useState<Mode>('chat')
  const [idleSearch, setIdleSearch] = useState(true)
  const [disconnected, setDisconnected] = useState(false)
  // The hooks below are subscribed once or need each other, so they talk through refs:
  // the message just sent, the one waiting to be sent again, and whether that one has left.
  const lastSent = useRef<SentMessage | null>(null)
  const waitingRef = useRef<SentMessage | null>(null)
  const resent = useRef(false)
  // These three are filled in further down, when what they need exists.
  const reconnectedRef = useRef<(snapshot: PersistedState) => void>(() => undefined)
  const newChatRef = useRef<() => void>(() => undefined)
  const openChatRef = useRef<(id: string) => void>(() => undefined)
  const compactingRef = useRef(false)

  const {
    notice,
    setNotice,
    streaming,
    setStreaming,
    streamingRef,
    activity,
    setActivity,
    frame,
    mergeSnapshot,
    adoptReply,
    applyEvent
  } = useReplyEvents({
    setState,
    setDraft,
    setPhoto,
    setDocuments,
    setWaiting,
    setDisconnected,
    lastSent,
    waitingRef,
    resent
  })

  const pageReady = state !== null
  const { menu, setMenu, drag, shell } = useSwipeMenu(pageReady, settingsRef)
  const { retrying, retryServer } = useConnection({
    setState,
    setStatus,
    setSettingsOpen,
    setDisconnected,
    adoptReply,
    applyEvent,
    frame,
    reconnectedRef,
    newChatRef,
    openChatRef
  })

  // Esc stops the answer. An open sheet, menu or field closes first: Esc is theirs.
  useEffect(() => {
    /** Stops the answer or the summary when Esc belongs to nobody else. */
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
      if (settingsRef.current || event.target instanceof HTMLInputElement) return
      if (streamingRef.current || compactingRef.current) window.lume.stopChat()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- a ref or setter handed in from outside never changes
  }, [])

  useEffect(() => {
    if (pageReady || disconnected) closeSplash()
  }, [pageReady, disconnected])

  const tries = useFirstTries(state?.conversations, state?.settings.quaderni)

  /**
   * Saves some settings and shows the result.
   *
   * @param patch Only the settings that change.
   */
  function applySettings(patch: Partial<Settings>) {
    void window.lume.saveSettings(patch).then(mergeSnapshot)
  }

  /** Opens the settings with fresh values: another device may have changed them. */
  function openSettings() {
    setMenu(false)
    setSheet(null)
    void window.lume
      .getState()
      .then(mergeSnapshot)
      .finally(() => setSettingsOpen(true))
  }

  const active = state?.conversations.find((conversation) => conversation.id === state.activeId) ?? null

  const { send, editLast, retryLast } = useSend({
    state,
    setState,
    active,
    draft,
    setDraft,
    photo,
    setPhoto,
    documents,
    setDocuments,
    idleMode,
    idleSearch,
    streaming,
    setStreaming,
    streamingRef,
    setActivity,
    setNotice,
    setWaiting,
    setHint,
    waitingRef,
    lastSent,
    mergeSnapshot
  })
  const {
    unloading,
    unload,
    compacting,
    compactError,
    compact,
    deleted,
    setDeleted,
    deleteChat,
    undoDelete,
    newChat,
    saveProject,
    deleteProject,
    startTry,
    decideMemory,
    decideAutomation,
    mutate
  } = useChatActions({
    state,
    active,
    streaming,
    setStatus,
    setActivity,
    setDisconnected,
    setMenu,
    setSheet,
    setProjectId,
    setPendingSearch,
    setHint,
    setDraft,
    setPhoto,
    setDocuments,
    openSettings,
    mergeSnapshot
  })
  compactingRef.current = compacting
  newChatRef.current = () => {
    void newChat()
  }
  // From a click on the notification of an automation.
  openChatRef.current = (id) => {
    setMenu(false)
    void mutate(() => window.lume.setActive(id), true)
  }

  // After a reconnection: send the waiting message in its own chat, otherwise just catch up.
  reconnectedRef.current = (snapshot) => {
    const pending = waitingRef.current
    if (pending && !streamingRef.current) {
      waitingRef.current = null
      resent.current = true
      setWaiting(false)
      void send(pending.text, stayOn(snapshot, pending.conversationId), pending.image, pending.documenti)
      return
    }
    if (resent.current) return
    setState((current) => stayOn(snapshot, current?.activeId))
    adoptReply(snapshot)
  }

  // The language chosen in the settings, once they are known; until then that of this device.
  const language = linguaDa(state?.settings.lingua, navigator.language)
  // What is not a component, such as the bridge to the computer, reads the language from here.
  useEffect(() => {
    document.documentElement.lang = language
    // The splash screen of the next opening is drawn before the settings arrive.
    if (state) localStorage.setItem('lume-lingua', language)
  }, [language, state])

  if (disconnected && window.lume.kind === 'remote') {
    return (
      <LanguageContext.Provider value={language}>
        <ServerUnreachable retrying={retrying} waiting={waiting} onRetry={() => void retryServer()} />
      </LanguageContext.Provider>
    )
  }

  if (!state) {
    return <div className="grid h-full place-items-center text-sm text-white/50">{TESTI[language].access.opening}</div>
  }

  const notebooks = normalizeNotebooks({
    nota: state.settings.nota,
    quaderni: state.settings.quaderni,
    quadernoId: state.settings.quadernoId
  })
  const settings = { ...state.settings, ...notebooks }
  const model = active?.model || settings.defaultModel
  const activeProject = projectsOf(notebooks.quaderni).find((quaderno) => quaderno.id === active?.quadernoId)
  const expiring = expiringChats(state.conversations, settings.retentionDays)

  // On a narrow screen the sidebar is a drawer: `openness` goes from 0, closed, to 1, open.
  const narrow = window.matchMedia('(max-width: 767px)').matches
  const openness = narrow ? (drag ?? (menu ? 1 : 0)) : 1

  // What the sidebar and the chat screen read, one slice per topic.
  const sidebar = sidebarHandlers(
    {
      setMenu,
      setSheet,
      setProjectId,
      setPendingSearch,
      setHint,
      setSeenExpiries,
      newChat,
      deleteChat,
      mutate,
      mergeSnapshot
    },
    Boolean(state.automazioni),
    expiring
  )
  const chatList: ChatList = {
    conversations: state.conversations,
    notebooks: settings.quaderni,
    activeId: state.activeId,
    answeringId: streaming?.conversationId ?? null
  }
  const footer: FooterState = {
    status,
    model,
    unloading,
    onUnload: () => void unload(),
    onOpenSettings: openSettings,
    triesDone: tries.done.size,
    onFirstTries: () => {
      setMenu(false)
      setSheet('prove')
    }
  }
  const expiry: Expiry = {
    ...sidebar.expiry,
    list: expiring,
    pinnedCount: state.conversations.filter((chat) => chat.fissata).length
  }
  const openChat: OpenChat = {
    // Before the first message there is no chat yet: show an empty one with the choices made so far.
    conversation: active
      ? { ...active, model: active.model || state.settings.defaultModel }
      : unsavedChat(idleMode, settings.defaultModel, idleSearch),
    status,
    busy: streaming !== null || compacting,
    activity: compacting || (streaming && streaming.conversationId === (active?.id ?? '')) ? activity : '',
    streamingMessageId: streaming && streaming.conversationId === active?.id ? streaming.messageId : null
  }
  const messageBox: MessageBox = {
    draft,
    onDraft: setDraft,
    image: photo,
    onImage: setPhoto,
    documents,
    onDocuments: setDocuments,
    onSend: (text) => void send(text),
    onStop: () => window.lume.stopChat()
  }
  const promptsState = promptsHandlers(state.prompts ?? [], { setDraft, setSheet, setMenu, mergeSnapshot })
  const choices: ChatChoices = {
    ...choiceHandlers({ active, idleSearch, setIdleMode, setIdleSearch, mutate, mergeSnapshot }),
    think: settings.think,
    numCtx: settings.numCtx,
    external: externalService(settings, model, status?.remoti)
  }
  const commands: ChatCommands = {
    onNew: () => void newChat(),
    onOpenMenu: () => setMenu(true),
    onEditLast: () => void editLast(),
    onRetryLast: (model) => void retryLast(model),
    onBranch: (messageId) => {
      if (active) void mutate(() => window.lume.diramaChat(active.id, messageId), true)
    },
    onFollowUp: (text) => void send(text, undefined, null, null),
    onQuote: (text) => void send(text, undefined, null, null),
    onMemory: (keep) => void decideMemory(keep),
    onAutomation: async (messageId, choice) => {
      const proposal = active?.messages.find((message) => message.id === messageId)?.automazione?.proposta
      const problem = await decideAutomation(messageId, choice)
      if (!problem && choice === 'cambia' && proposal) {
        overlays.setAutomationSeed(proposal)
        setSheet('automazioni')
      }
      return problem
    },
    onCompact: () => void compact()
  }
  const alerts: ChatAlerts = {
    compactError,
    warning: notice,
    hint,
    onFix: window.lume.preparazione ? () => setSheet('preparazione') : undefined
  }
  // What opens over the chat reads these.
  const sheetData: SheetData = { state, settings, busy: streaming !== null, tries }
  const sheetActions: SheetActions = {
    setStatus,
    setPendingSearch,
    setHint,
    mutate,
    mergeSnapshot,
    applySettings,
    startTry
  }
  const changes: Changes = { deleted, setDeleted, undoDelete, saveProject, deleteProject }

  return (
    <LanguageContext.Provider value={language}>
      <Tooltip.Provider delayDuration={350}>
        <ExpiryContext.Provider value={expiry}>
          <PromptsContext.Provider value={promptsState}>
            <div ref={shell} className="flex h-full">
              <div className="menu-presa" aria-hidden="true" />
              <button
                type="button"
                className={`phone-shade md:hidden ${drag != null ? 'is-dragging' : ''}`}
                style={{ opacity: openness, pointerEvents: openness > 0 ? 'auto' : 'none' }}
                aria-label={TESTI[language].chat.closeChats}
                tabIndex={openness > 0 ? 0 : -1}
                onClick={() => setMenu(false)}
              />
              <div
                className={`phone-drawer md:static md:inset-auto md:z-auto md:flex ${drag != null ? 'is-dragging' : ''}`}
                style={
                  narrow
                    ? {
                        transform: `translateX(${(openness - 1) * 100}%)`,
                        pointerEvents: openness > 0 ? 'auto' : 'none'
                      }
                    : undefined
                }
                aria-hidden={narrow ? openness === 0 : undefined}
              >
                <ChatListContext.Provider value={chatList}>
                  <RowCommandsContext.Provider value={sidebar.rows}>
                    <SidebarCommandsContext.Provider value={sidebar.commands}>
                      <FooterContext.Provider value={footer}>
                        <Sidebar />
                      </FooterContext.Provider>
                    </SidebarCommandsContext.Provider>
                  </RowCommandsContext.Provider>
                </ChatListContext.Provider>
              </div>
              <OpenChatContext.Provider value={openChat}>
                <MessageBoxContext.Provider value={messageBox}>
                  <ChatChoicesContext.Provider value={choices}>
                    <ChatCommandsContext.Provider value={commands}>
                      <ChatAlertsContext.Provider value={alerts}>
                        <ChatPane
                          initialSearch={pendingSearch}
                          projectName={activeProject?.nome}
                          expiryNotice={needsWarning(expiring, seenExpiries) ? <ExpiryNotice /> : undefined}
                        />
                      </ChatAlertsContext.Provider>
                    </ChatCommandsContext.Provider>
                  </ChatChoicesContext.Provider>
                </MessageBoxContext.Provider>
              </OpenChatContext.Provider>
              <PageUpdater busy={streaming != null} />
              <OverlaysContext.Provider value={overlays}>
                <SheetDataContext.Provider value={sheetData}>
                  <SheetActionsContext.Provider value={sheetActions}>
                    <ChangesContext.Provider value={changes}>
                      <AppSheets />
                    </ChangesContext.Provider>
                  </SheetActionsContext.Provider>
                </SheetDataContext.Provider>
              </OverlaysContext.Provider>
            </div>
          </PromptsContext.Provider>
        </ExpiryContext.Provider>
      </Tooltip.Provider>
    </LanguageContext.Provider>
  )
}
