import { useEffect, useRef, useState } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { normalizeNotebooks, projectsOf } from '../../shared/notebooks'
import { linguaDa, TESTI } from '../../shared/lingue/index'
import { needsWarning, expiringChats } from '../../shared/retention'
import type { OllamaStatus, PersistedState, Settings } from '../../shared/types'
import { AppSheets } from './app/AppSheets'
import {
  alertsSlice,
  chatListSlice,
  choicesSlice,
  commandsSlice,
  footerSlice,
  messageBoxSlice,
  openChatSlice
} from './app/chatSlices'
import { bind, ContextStack } from './app/ContextStack'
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
import { useComposer } from './app/useComposer'
import { useReconnected } from './app/useReconnected'
import { useDocumentLanguage, useEscapeToStop } from './app/windowEffects'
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
  OpenChatContext
} from './components/chat/conversation'
import { useFirstTries } from './components/onboarding/FirstTries'
import { closeSplash } from './splash'
import { LanguageContext } from './language'
import { PromptsContext } from './components/prompts/promptsState'
import { promptsHandlers } from './app/promptsHandlers'
import { MenuDrawer } from './components/sidebar/MenuDrawer'
import { Sidebar } from './components/sidebar/Sidebar'
import {
  ChatListContext,
  ExpiryContext,
  FooterContext,
  RowCommandsContext,
  SidebarCommandsContext,
  type Expiry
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
  const composer = useComposer()
  const { hint, waiting, setDraft, setHint, setWaiting, setPendingSearch, pendingSearch } = composer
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
    composer,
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

  useEscapeToStop(settingsRef, streamingRef, compactingRef)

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
    composer,
    streaming,
    setStreaming,
    streamingRef,
    setActivity,
    setNotice,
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
    composer,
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

  useReconnected(reconnectedRef, { waitingRef, resent, streamingRef, setState, setWaiting, send, adoptReply })

  // The language chosen in the settings, once they are known; until then that of this device.
  const language = linguaDa(state?.settings.lingua, navigator.language)
  useDocumentLanguage(language, state !== null)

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

  // What the sidebar and the chat screen read, one slice per topic.
  const screen = { state, settings, active, status, streaming, composer }
  const actions = {
    mutate,
    mergeSnapshot,
    newChat: () => newChat(),
    setMenu,
    setSheet,
    setAutomationSeed: overlays.setAutomationSeed,
    send,
    editLast,
    retryLast,
    decideMemory,
    decideAutomation,
    compact
  }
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
  const footer = footerSlice(screen, {
    model,
    unloading,
    triesDone: tries.done.size,
    unload: () => void unload(),
    openSettings,
    openTries: () => {
      setMenu(false)
      setSheet('prove')
    }
  })
  const expiry: Expiry = {
    ...sidebar.expiry,
    list: expiring,
    pinnedCount: state.conversations.filter((chat) => chat.fissata).length
  }
  const alerts = alertsSlice({
    compactError,
    notice,
    hint,
    fix: window.lume.preparazione ? () => setSheet('preparazione') : undefined
  })

  return (
    <ContextStack
      bindings={[
        bind(LanguageContext, language),
        bind(ExpiryContext, expiry),
        bind(PromptsContext, promptsHandlers(state.prompts ?? [], { setDraft, setSheet, setMenu, mergeSnapshot }))
      ]}
    >
      <Tooltip.Provider delayDuration={350}>
        <div ref={shell} className="flex h-full">
          <div className="menu-presa" aria-hidden="true" />
          <MenuDrawer position={{ menu, drag }} onClose={() => setMenu(false)}>
            <ContextStack
              bindings={[
                bind(ChatListContext, chatListSlice(screen)),
                bind(RowCommandsContext, sidebar.rows),
                bind(SidebarCommandsContext, sidebar.commands),
                bind(FooterContext, footer)
              ]}
            >
              <Sidebar />
            </ContextStack>
          </MenuDrawer>
          <ContextStack
            bindings={[
              bind(OpenChatContext, openChatSlice(screen, compacting, activity)),
              bind(MessageBoxContext, messageBoxSlice(composer, send)),
              bind(ChatChoicesContext, choicesSlice(screen, actions, model)),
              bind(ChatCommandsContext, commandsSlice(screen, actions)),
              bind(ChatAlertsContext, alerts)
            ]}
          >
            <ChatPane
              initialSearch={pendingSearch}
              projectName={activeProject?.nome}
              expiryNotice={needsWarning(expiring, seenExpiries) ? <ExpiryNotice /> : undefined}
            />
          </ContextStack>
          <PageUpdater busy={streaming != null} />
          <ContextStack
            bindings={[
              bind(OverlaysContext, overlays),
              bind(SheetDataContext, { state, settings, busy: streaming !== null, tries } satisfies SheetData),
              bind(SheetActionsContext, {
                setStatus,
                setPendingSearch,
                setHint,
                mutate,
                mergeSnapshot,
                applySettings,
                startTry
              } satisfies SheetActions),
              bind(ChangesContext, { deleted, setDeleted, undoDelete, saveProject, deleteProject } satisfies Changes)
            ]}
          >
            <AppSheets />
          </ContextStack>
        </div>
      </Tooltip.Provider>
    </ContextStack>
  )
}
