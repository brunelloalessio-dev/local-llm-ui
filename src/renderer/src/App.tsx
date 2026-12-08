import { useEffect, useRef, useState } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { normalizeNotebooks, projectsOf } from '../../shared/notebooks'
import { stayOn } from '../../shared/keepActiveChat'
import { externalService } from '../../shared/modelLocation'
import { linguaDa } from '../../shared/lingue/index'
import { needsWarning, expiringChats, expiryMark } from '../../shared/retention'
import type { Attachment, Mode, OllamaStatus, PersistedState, Settings } from '../../shared/types'
import { AppSheets } from './app/AppSheets'
import { choiceHandlers, unsavedChat } from './app/chatChoices'
import type { SentMessage } from './app/conversationState'
import type { Sheet } from './app/sheet'
import { useChatActions } from './app/useChatActions'
import { useConnection } from './app/useConnection'
import { useReplyEvents } from './app/useReplyEvents'
import { useSend } from './app/useSend'
import { useSwipeMenu } from './app/useSwipeMenu'
import { PageUpdater } from './components/phone/PageUpdater'
import { ExpiryNotice } from './components/sidebar/ExpiryNotice'
import { readSeenExpiries, saveSeenExpiries } from './components/sidebar/seenExpiries'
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
import { Sidebar } from './components/sidebar/Sidebar'

/**
 * The whole screen once access is settled: the sidebar, the chat and what opens over them.
 * It holds the state shared by those parts; the logic lives in the hooks of `app/`.
 * With no props. Shows a waiting line while loading, and `ServerUnreachable` if a browser loses the computer.
 */
export default function App() {
  const [state, setState] = useState<PersistedState | null>(null)
  const [status, setStatus] = useState<OllamaStatus | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [sheet, setSheet] = useState<Sheet>(null)
  const [seenExpiries, setSeenExpiries] = useState(readSeenExpiries)
  const [hint, setHint] = useState('')
  // The first-run check happens only once.
  const firstRunChecked = useRef(false)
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
  const settingsRef = useRef(settingsOpen)
  /** The project whose instructions are being looked at; empty string for a new one. */
  const [projectId, setProjectId] = useState<string | null>(null)
  // True while anything is open over the chat: then Esc and swipes are not for the chat.
  settingsRef.current = settingsOpen || sheet !== null || projectId !== null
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

  // The first time starts from the two questions, then the checklist. The computer says whether it is
  // a first time: the checklist alone also opens as long as nothing has been written.
  useEffect(() => {
    if (!state || firstRunChecked.current) return
    firstRunChecked.current = true
    const setup = window.lume.preparazione
    if (!setup) return
    const needsCheck =
      !localStorage.getItem('lume-preparata') && state.conversations.every((chat) => chat.messages.length === 0)
    void setup
      .primaVolta()
      .catch(() => false)
      .then((firstTime) => {
        if (firstTime) setSheet('scelte')
        else if (needsCheck) setSheet('preparazione')
      })
  }, [state])

  /** Records that the first-run questions were answered and goes on to the checklist. */
  function finishChoices() {
    void window.lume.preparazione?.sceltaFatta()
    setSheet('preparazione')
  }

  /** Closes the checklist for good and reads the model status again. */
  function closeSetup() {
    localStorage.setItem('lume-preparata', '1')
    setSheet(null)
    void window.lume.ollamaStatus().then(setStatus)
  }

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

  if (disconnected && window.lume.kind === 'remote') {
    return <ServerUnreachable retrying={retrying} waiting={waiting} onRetry={() => void retryServer()} />
  }

  if (!state) {
    return <div className="grid h-full place-items-center text-sm text-white/50">Apro Fioca…</div>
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
  const pinnedCount = state.conversations.filter((chat) => chat.fissata).length

  // On a narrow screen the sidebar is a drawer: `openness` goes from 0, closed, to 1, open.
  const narrow = window.matchMedia('(max-width: 767px)').matches
  const openness = narrow ? (drag ?? (menu ? 1 : 0)) : 1

  // What the chat screen reads, one slice per topic.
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
    onRetryLast: () => void retryLast(),
    onFollowUp: (text) => void send(text, undefined, null, null),
    onQuote: (text) => void send(text, undefined, null, null),
    onMemory: (keep) => void decideMemory(keep),
    onCompact: () => void compact()
  }
  const alerts: ChatAlerts = {
    compactError,
    warning: notice,
    hint,
    onFix: window.lume.preparazione ? () => setSheet('preparazione') : undefined
  }

  return (
    <LanguageContext.Provider value={linguaDa(settings.lingua, navigator.language)}>
      <Tooltip.Provider delayDuration={350}>
        <div ref={shell} className="flex h-full">
          <div className="menu-presa" aria-hidden="true" />
          <button
            type="button"
            className={`phone-shade md:hidden ${drag != null ? 'is-dragging' : ''}`}
            style={{ opacity: openness, pointerEvents: openness > 0 ? 'auto' : 'none' }}
            aria-label="Chiudi conversazioni"
            tabIndex={openness > 0 ? 0 : -1}
            onClick={() => setMenu(false)}
          />
          <div
            className={`phone-drawer md:static md:inset-auto md:z-auto md:flex ${drag != null ? 'is-dragging' : ''}`}
            style={
              narrow
                ? { transform: `translateX(${(openness - 1) * 100}%)`, pointerEvents: openness > 0 ? 'auto' : 'none' }
                : undefined
            }
            aria-hidden={narrow ? openness === 0 : undefined}
          >
            <Sidebar
              notebooks={settings.quaderni}
              onNewIn={(id) => void newChat(id)}
              onProject={(id) => {
                setMenu(false)
                setProjectId(id)
              }}
              onMove={(id, quadernoId) => void mutate(() => window.lume.patchConversation(id, { quadernoId }))}
              conversations={state.conversations}
              activeId={state.activeId}
              status={status}
              model={model}
              streamingConversationId={streaming?.conversationId ?? null}
              onNew={() => void newChat()}
              onSelect={(id, search) => {
                setPendingSearch(search || '')
                setHint('')
                setMenu(false)
                void mutate(() => window.lume.setActive(id), true)
              }}
              onRename={(id, title) => void mutate(() => window.lume.renameConversation(id, title))}
              onDelete={(id) => void deleteChat(id)}
              onPin={(id, pinned) => void mutate(() => window.lume.fissaConversazione(id, pinned))}
              // A computer not yet updated does not send the list: then the entry is not there.
              onAutomations={
                state.automazioni
                  ? () => {
                      setMenu(false)
                      setSheet('automazioni')
                      void window.lume
                        .getState()
                        .then(mergeSnapshot)
                        .catch(() => undefined)
                    }
                  : undefined
              }
              onUnload={() => void unload()}
              unloading={unloading}
              onOpenSettings={openSettings}
              triesDone={tries.done.size}
              onFirstTries={() => {
                setMenu(false)
                setSheet('prove')
              }}
              onClose={() => setMenu(false)}
            />
          </div>
          <OpenChatContext.Provider value={openChat}>
            <MessageBoxContext.Provider value={messageBox}>
              <ChatChoicesContext.Provider value={choices}>
                <ChatCommandsContext.Provider value={commands}>
                  <ChatAlertsContext.Provider value={alerts}>
                    <ChatPane
                      initialSearch={pendingSearch}
                      projectName={activeProject && `Progetto ${activeProject.nome}`}
                      expiryNotice={
                        needsWarning(expiring, seenExpiries) ? (
                          <ExpiryNotice
                            list={expiring}
                            pinnedCount={pinnedCount}
                            onShow={() => setSheet('scadenze')}
                            onDismiss={() => {
                              const marks = expiring.map(({ chat }) => expiryMark(chat))
                              saveSeenExpiries(marks)
                              setSeenExpiries(marks)
                            }}
                          />
                        ) : undefined
                      }
                    />
                  </ChatAlertsContext.Provider>
                </ChatCommandsContext.Provider>
              </ChatChoicesContext.Provider>
            </MessageBoxContext.Provider>
          </OpenChatContext.Provider>
          <PageUpdater busy={streaming != null} />
          <AppSheets
            state={state}
            settings={settings}
            sheet={sheet}
            setSheet={setSheet}
            settingsOpen={settingsOpen}
            setSettingsOpen={setSettingsOpen}
            projectId={projectId}
            setProjectId={setProjectId}
            deleted={deleted}
            setDeleted={setDeleted}
            undoDelete={undoDelete}
            saveProject={saveProject}
            deleteProject={deleteProject}
            expiring={expiring}
            pinnedCount={pinnedCount}
            streaming={streaming}
            tries={tries}
            setStatus={setStatus}
            setPendingSearch={setPendingSearch}
            setHint={setHint}
            setMenu={setMenu}
            mutate={mutate}
            mergeSnapshot={mergeSnapshot}
            applySettings={applySettings}
            finishChoices={finishChoices}
            closeSetup={closeSetup}
            startTry={startTry}
          />
        </div>
      </Tooltip.Provider>
    </LanguageContext.Provider>
  )
}
