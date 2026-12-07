import { useCallback, useEffect, useRef, useState } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import type { ChatEvent, Conversation, Mode, OllamaStatus, PersistedState } from '../../shared/types'
import { ChatPane } from './components/ChatPane'
import { dimenticaServer } from './remoteClient'
import { SettingsModal } from './components/SettingsModal'
import { Sidebar } from './components/Sidebar'

type Pending = { conversationId: string; messageId: string; content: string; thinking: string }

function nuovoId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  }
}

export default function App() {
  const [state, setState] = useState<PersistedState | null>(null)
  const [status, setStatus] = useState<OllamaStatus | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [draft, setDraft] = useState('')
  const [idleMode, setIdleMode] = useState<Mode>('chat')
  const [idleSearch, setIdleSearch] = useState(false)
  const [streaming, setStreaming] = useState<{ conversationId: string; messageId: string } | null>(null)
  const [activity, setActivity] = useState('')
  const pending = useRef<Pending | null>(null)
  const frame = useRef(0)
  const streamingRef = useRef(streaming)
  streamingRef.current = streaming

  const mergeSnapshot = useCallback((snapshot: PersistedState) => {
    setState((current) => {
      const live = streamingRef.current
      if (!current || !live) return snapshot
      return {
        ...snapshot,
        conversations: snapshot.conversations.map((conversation) => {
          if (conversation.id !== live.conversationId) return conversation
          return current.conversations.find((item) => item.id === conversation.id) ?? conversation
        })
      }
    })
  }, [])

  const flush = useCallback(() => {
    frame.current = 0
    const extra = pending.current
    pending.current = null
    if (!extra || (!extra.content && !extra.thinking)) return
    setState((current) => {
      if (!current) return current
      return {
        ...current,
        conversations: current.conversations.map((conversation) => {
          if (conversation.id !== extra.conversationId) return conversation
          return {
            ...conversation,
            messages: conversation.messages.map((message) =>
              message.id === extra.messageId
                ? {
                    ...message,
                    content: message.content + extra.content,
                    thinking: extra.thinking ? `${message.thinking || ''}${extra.thinking}` : message.thinking
                  }
                : message
            )
          }
        })
      }
    })
  }, [])

  const queue = useCallback(
    (conversationId: string, messageId: string, kind: 'content' | 'thinking', delta: string) => {
      const current = pending.current
      if (!current || current.messageId !== messageId) {
        if (current) flush()
        pending.current = { conversationId, messageId, content: '', thinking: '' }
      }
      pending.current![kind] += delta
      if (!frame.current) frame.current = requestAnimationFrame(flush)
    },
    [flush]
  )

  useEffect(() => {
    let alive = true
    void window.lume.getState().then((snapshot) => {
      if (alive) setState(snapshot)
    }).catch(() => {
      dimenticaServer()
    })
    const pullStatus = () => {
      void window.lume.ollamaStatus().then((next) => {
        if (alive) setStatus(next)
      })
    }
    pullStatus()
    const timer = window.setInterval(pullStatus, 5000)
    const offCommand = window.lume.onCommand((command) => {
      if (command === 'settings') setSettingsOpen(true)
      if (command === 'new-chat') void window.lume.createConversation().then((snapshot) => setState(snapshot))
    })
    const offChat = window.lume.onChatEvent((event) => applyEvent(event))
    return () => {
      alive = false
      window.clearInterval(timer)
      offCommand()
      offChat()
      if (frame.current) cancelAnimationFrame(frame.current)
    }
    // applyEvent è stabile rispetto al mount: legge i ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function applyEvent(event: ChatEvent) {
    if (event.type === 'token') {
      queue(event.conversationId, event.messageId, 'content', event.delta)
      return
    }
    if (event.type === 'thinking') {
      queue(event.conversationId, event.messageId, 'thinking', event.delta)
      return
    }
    if (event.type === 'activity') {
      setActivity(event.text)
      return
    }
    if (frame.current) {
      cancelAnimationFrame(frame.current)
      flush()
    }
    if (event.type === 'trace') {
      setState((current) => {
        if (!current) return current
        return {
          ...current,
          conversations: current.conversations.map((conversation) => {
            if (conversation.id !== event.conversationId) return conversation
            return {
              ...conversation,
              messages: conversation.messages.map((message) =>
                message.id === event.messageId
                  ? { ...message, traces: [...(message.traces || []), event.trace] }
                  : message
              )
            }
          })
        }
      })
      return
    }
    if (event.type === 'done' || event.type === 'aborted') {
      pending.current = null
      setStreaming(null)
      setActivity('')
      setState((current) => replaceConversation(current, event.conversation))
      return
    }
    if (event.type === 'error') {
      pending.current = null
      setStreaming(null)
      setActivity('')
      if (event.conversation) {
        setState((current) => replaceConversation(current, event.conversation!))
        return
      }
      setState((current) => patchMessage(current, event.conversationId, event.messageId, (message) => ({ ...message, error: event.message })))
    }
  }

  const active = state?.conversations.find((conversation) => conversation.id === state.activeId) ?? null

  async function send(text?: string) {
    const content = (text ?? draft).trim()
    if (!content || streaming || !state) return
    let conversation = active
    if (!conversation) {
      const snapshot = await window.lume.createConversation()
      conversation = snapshot.conversations[0] ?? null
      if (conversation) setState(snapshot)
    }
    if (!conversation) return
    const mode = active?.mode ?? idleMode
    const webSearch = active?.webSearch ?? idleSearch
    const model = active?.model || state.settings.defaultModel
    const userId = nuovoId()
    const assistantId = nuovoId()
    const conversationId = conversation.id
    setDraft('')
    setStreaming({ conversationId, messageId: assistantId })
    setActivity('Attendo il modello…')
    setState((current) => {
      if (!current) return current
      const exists = current.conversations.some((item) => item.id === conversationId)
      const list = exists ? current.conversations : [conversation, ...current.conversations]
      return {
        ...current,
        activeId: conversationId,
        conversations: list.map((item) =>
          item.id === conversationId
            ? {
                ...item,
                mode,
                model,
                webSearch,
                title: item.title === 'Nuova chat' ? content.replace(/\s+/g, ' ').trim().slice(0, 48) : item.title,
                messages: [
                  ...item.messages,
                  { id: userId, role: 'user' as const, content },
                  { id: assistantId, role: 'assistant' as const, content: '', traces: [] }
                ]
              }
            : item
        )
      }
    })
    window.lume.startChat({
      conversationId,
      userId,
      assistantId,
      text: content,
      mode,
      model,
      webSearch
    })
  }

  async function mutate(run: () => Promise<PersistedState>) {
    mergeSnapshot(await run())
  }

  if (!state) {
    return <div className="grid h-full place-items-center text-sm text-white/50">Apro Lume…</div>
  }

  const model = active?.model || state.settings.defaultModel

  return (
    <Tooltip.Provider delayDuration={350}>
    <div className="flex h-full">
      {menu && (
        <button
          type="button"
          className="fixed inset-0 z-20 bg-black/60 md:hidden"
          aria-label="Chiudi conversazioni"
          onClick={() => setMenu(false)}
        />
      )}
      <div className={`${menu ? 'fixed inset-0 z-30 flex' : 'hidden'} md:static md:inset-auto md:flex`}>
        <Sidebar
          conversations={state.conversations}
          activeId={state.activeId}
          status={status}
          model={model}
          streamingConversationId={streaming?.conversationId ?? null}
          onNew={() => {
            setMenu(false)
            void mutate(() => window.lume.createConversation())
          }}
          onSelect={(id) => {
            setMenu(false)
            void mutate(() => window.lume.setActive(id))
          }}
          onRename={(id, title) => void mutate(() => window.lume.renameConversation(id, title))}
          onDelete={(id) => void mutate(() => window.lume.deleteConversation(id))}
          onOpenSettings={() => {
            setMenu(false)
            setSettingsOpen(true)
          }}
          onClose={() => setMenu(false)}
        />
      </div>
      <ChatPane
        onOpenMenu={() => setMenu(true)}
        conversation={
          active
            ? { ...active, model: active.model || state.settings.defaultModel }
            : {
                id: '',
                title: 'Nuova chat',
                mode: idleMode,
                model: state.settings.defaultModel,
                webSearch: idleSearch,
                createdAt: 0,
                updatedAt: 0,
                messages: [],
                transcript: []
              }
        }
        status={status}
        draft={draft}
        onDraft={setDraft}
        busy={streaming !== null}
        activity={streaming && streaming.conversationId === (active?.id ?? '') ? activity : ''}
        streamingMessageId={streaming && streaming.conversationId === active?.id ? streaming.messageId : null}
        onSend={(text) => void send(text)}
        onStop={() => window.lume.stopChat()}
        onMode={(mode) => {
          const webSearch = mode === 'chat' ? (active?.webSearch ?? idleSearch) : true
          if (!active) {
            setIdleMode(mode)
            setIdleSearch(webSearch)
            return
          }
          void mutate(() => window.lume.patchConversation(active.id, { mode, webSearch }))
        }}
        onModel={(next) => {
          if (!active) {
            void window.lume.saveSettings({ defaultModel: next }).then(mergeSnapshot)
            return
          }
          void mutate(() => window.lume.patchConversation(active.id, { model: next }))
        }}
        onWebSearch={(webSearch) => {
          if (!active) {
            setIdleSearch(webSearch)
            return
          }
          void mutate(() => window.lume.patchConversation(active.id, { webSearch }))
        }}
        think={state.settings.think}
        onThink={(think) => {
          void window.lume.saveSettings({ think }).then(mergeSnapshot)
        }}
      />
      {settingsOpen && (
        <SettingsModal
          initial={state.settings}
          onClose={() => setSettingsOpen(false)}
          onSave={(settings) => {
            void window.lume.saveSettings(settings).then((snapshot) => {
              mergeSnapshot(snapshot)
              setSettingsOpen(false)
              void window.lume.ollamaStatus().then(setStatus)
            })
          }}
        />
      )}
    </div>
    </Tooltip.Provider>
  )
}

function replaceConversation(current: PersistedState | null, conversation: Conversation): PersistedState | null {
  if (!current) return current
  const exists = current.conversations.some((item) => item.id === conversation.id)
  const conversations = exists
    ? current.conversations.map((item) => (item.id === conversation.id ? conversation : item))
    : [conversation, ...current.conversations]
  return {
    ...current,
    conversations: conversations.sort((a, b) => b.updatedAt - a.updatedAt),
    activeId: current.activeId
  }
}

function patchMessage(
  current: PersistedState | null,
  conversationId: string,
  messageId: string,
  update: (message: Conversation['messages'][number]) => Conversation['messages'][number]
): PersistedState | null {
  if (!current) return current
  return {
    ...current,
    conversations: current.conversations.map((conversation) =>
      conversation.id === conversationId
        ? { ...conversation, messages: conversation.messages.map((message) => (message.id === messageId ? update(message) : message)) }
        : conversation
    )
  }
}
