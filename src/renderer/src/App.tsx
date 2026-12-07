import { useCallback, useEffect, useRef, useState } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { normalizzaQuaderni } from '../../shared/quaderni'
import { conDocumenti, documentiDi } from '../../shared/allegati'
import { mettiVoce, unisciPezzo } from '../../shared/pezzi'
import { giornoLocale, richiestaDigest } from '../../shared/digest'
import { servizioEsterno } from '../../shared/modello'
import type { Prova } from '../../shared/prove'
import type { ChatEvent, Conversation, Documento, Mode, OllamaStatus, PersistedState, Settings, Versione } from '../../shared/types'
import { AggiornaPagina } from './components/AggiornaPagina'
import { MacAssente } from './components/Accesso'
import { ChatPane } from './components/ChatPane'
import { Preparazione } from './components/Preparazione'
import { PrimeProve, useProve } from './components/PrimeProve'
import { cercaServer, ricordaServer } from './remoteClient'
import { chiudiAvvio } from './avvio'
import { SettingsModal } from './components/SettingsModal'
import { Sidebar } from './components/Sidebar'

type Pending = {
  conversationId: string
  messageId: string
  content: string
  thinking: string
  da?: number
  daThinking?: number
}
type Attesa = { text: string; image: string | null; documenti: Documento[] }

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
  const [foglio, setFoglio] = useState<'preparazione' | 'prove' | null>(null)
  const [suggerimento, setSuggerimento] = useState('')
  const primoAvvio = useRef(false)
  const [menu, setMenu] = useState(false)
  const [trascina, setTrascina] = useState<number | null>(null)
  const shell = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState('')
  const [foto, setFoto] = useState<string | null>(null)
  const [documenti, setDocumenti] = useState<Documento[]>([])
  const [attesa, setAttesa] = useState(false)
  const [cercaPronta, setCercaPronta] = useState('')
  const [idleMode, setIdleMode] = useState<Mode>('chat')
  const [idleSearch, setIdleSearch] = useState(true)
  const [unloading, setUnloading] = useState(false)
  const [scollegato, setScollegato] = useState(false)
  const [riprovo, setRiprovo] = useState(false)
  const [compattando, setCompattando] = useState(false)
  const [compattaErrore, setCompattaErrore] = useState('')
  const [avviso, setAvviso] = useState('')
  const [streaming, setStreaming] = useState<{ conversationId: string; messageId: string } | null>(null)
  const [activity, setActivity] = useState('')
  const pending = useRef<Pending | null>(null)
  const menuRef = useRef(menu)
  const settingsRef = useRef(settingsOpen)
  const dragRef = useRef<number | null>(null)
  menuRef.current = menu
  settingsRef.current = settingsOpen || foglio !== null
  const frame = useRef(0)
  const streamingRef = useRef(streaming)
  streamingRef.current = streaming
  const mancati = useRef(0)
  const ultimoInvio = useRef<Attesa | null>(null)
  const attesaRef = useRef<Attesa | null>(null)
  const invioPartito = useRef(false)
  const inviaAttesa = useRef<(snapshot: PersistedState) => void>(() => undefined)
  const nuovaChatRef = useRef<() => void>(() => undefined)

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
                    content: unisciPezzo(message.content, extra.content, extra.da),
                    thinking: extra.thinking
                      ? unisciPezzo(message.thinking || '', extra.thinking, extra.daThinking)
                      : message.thinking
                  }
                : message
            )
          }
        })
      }
    })
  }, [])

  const queue = useCallback(
    (conversationId: string, messageId: string, kind: 'content' | 'thinking', delta: string, da?: number) => {
      const dove = kind === 'content' ? 'da' : 'daThinking'
      const current = pending.current
      const salta =
        current && current[kind] && da !== undefined && da !== (current[dove] ?? 0) + current[kind].length
      if (!current || current.messageId !== messageId || salta) {
        if (current) flush()
        pending.current = { conversationId, messageId, content: '', thinking: '' }
      }
      if (!pending.current![kind]) pending.current![dove] = da
      pending.current![kind] += delta
      if (!frame.current) frame.current = requestAnimationFrame(flush)
    },
    [flush]
  )

  const paginaPronta = state !== null

  useEffect(() => {
    const el = shell.current
    if (!paginaPronta || !el) return
    let startX = 0
    let startY = 0
    let base = 0
    let axis: '' | 'x' | 'y' = ''
    let active = false

    function setLive(value: number | null) {
      dragRef.current = value
      setTrascina(value)
    }

    function down(event: TouchEvent) {
      if (window.innerWidth >= 768 || settingsRef.current) return
      if (event.touches.length !== 1) return
      const touch = event.touches[0]
      const target = event.target
      const bordo = touch.clientX < 28 || (target instanceof Element && !!target.closest('.menu-presa'))
      if (!bordo && target instanceof Element && target.closest('input, textarea, button, select, a')) return
      if (bordo && !menuRef.current) event.preventDefault()
      startX = touch.clientX
      startY = touch.clientY
      base = menuRef.current ? 1 : 0
      axis = ''
      active = true
    }

    function move(event: TouchEvent) {
      if (!active || event.touches.length !== 1) return
      const touch = event.touches[0]
      const dx = touch.clientX - startX
      const dy = touch.clientY - startY
      if (!axis) {
        if (Math.hypot(dx, dy) < 10) return
        axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y'
        if (axis === 'y' || (base === 0 && dx < 0)) {
          active = false
          return
        }
      }
      if (axis !== 'x') return
      event.preventDefault()
      setLive(Math.min(1, Math.max(0, base + dx / window.innerWidth)))
    }

    function up() {
      if (!active && dragRef.current == null) return
      active = false
      const value = dragRef.current
      if (value == null) return
      setMenu(value > 0.45)
      setLive(null)
    }

    el.addEventListener('touchstart', down, { passive: false, capture: true })
    el.addEventListener('touchmove', move, { passive: false, capture: true })
    el.addEventListener('touchend', up, { capture: true })
    el.addEventListener('touchcancel', up, { capture: true })
    return () => {
      el.removeEventListener('touchstart', down, { capture: true })
      el.removeEventListener('touchmove', move, { capture: true })
      el.removeEventListener('touchend', up, { capture: true })
      el.removeEventListener('touchcancel', up, { capture: true })
    }
  }, [paginaPronta])

  useEffect(() => {
    let alive = true
    void window.lume.getState().then((snapshot) => {
      if (!alive) return
      mancati.current = 0
      setScollegato(false)
      setState(snapshot)
      adotta(snapshot)
    }).catch(() => {
      if (alive && window.lume.kind === 'remote') setScollegato(true)
    })
    const pullStatus = () => {
      void window.lume.ollamaStatus().then((next) => {
        if (!alive) return
        mancati.current = 0
        setStatus(next)
        setScollegato((era) => {
          if (era) {
            void window.lume.getState().then((snapshot) => {
              if (!alive) return
              inviaAttesa.current(snapshot)
            }).catch(() => {
              if (alive) setScollegato(true)
            })
          }
          return false
        })
      }).catch(() => {
        if (!alive || window.lume.kind !== 'remote') return
        mancati.current += 1
        if (mancati.current >= 2) setScollegato(true)
      })
    }
    pullStatus()
    const timer = window.setInterval(pullStatus, 5000)
    const offCommand = window.lume.onCommand((command) => {
      if (command === 'settings') setSettingsOpen(true)
      if (command === 'new-chat') nuovaChatRef.current()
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

  /** Se il Mac sta già scrivendo, lo schermo se ne accorge e segue. */
  function adotta(snapshot: PersistedState) {
    const corso = snapshot.inCorso ?? null
    streamingRef.current = corso
    setStreaming(corso)
    setActivity(corso ? 'Scrivo…' : '')
  }

  /** Rilegge tutto, restando sulla chat che si sta guardando. */
  function riallinea() {
    void window.lume
      .getState()
      .then((snapshot) => {
        pending.current = null
        setState((current) => {
          const resta = current?.activeId && snapshot.conversations.some((item) => item.id === current.activeId)
          return resta ? { ...snapshot, activeId: current.activeId } : snapshot
        })
        adotta(snapshot)
      })
      .catch(() => undefined)
  }

  /** Vero se l'evento riguarda la risposta che lo schermo sta seguendo. */
  function seguita(conversationId: string): boolean {
    return streamingRef.current?.conversationId === conversationId
  }

  function chiudiRisposta() {
    pending.current = null
    invioPartito.current = false
    streamingRef.current = null
    setStreaming(null)
    setActivity('')
    setAvviso('')
  }

  function applyEvent(event: ChatEvent) {
    if (event.type === 'risincronizza') {
      riallinea()
      return
    }
    if (event.type === 'inizio') {
      setState((current) => replaceConversation(current, event.conversation))
      if (!streamingRef.current) {
        const corso = { conversationId: event.conversation.id, messageId: event.messageId }
        streamingRef.current = corso
        setStreaming(corso)
        setActivity('Scrivo…')
      }
      return
    }
    if (event.type === 'token') {
      queue(event.conversationId, event.messageId, 'content', event.delta, event.da)
      return
    }
    if (event.type === 'thinking') {
      queue(event.conversationId, event.messageId, 'thinking', event.delta, event.da)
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
                  ? { ...message, traces: mettiVoce(message.traces || [], event.trace, event.indice) }
                  : message
              )
            }
          })
        }
      })
      return
    }
    if (event.type === 'coda') {
      setState((current) =>
        patchMessage(current, event.conversationId, event.messageId, (message) => ({
          ...message,
          seguiti: event.seguiti,
          memoria: event.memoria.length ? { righe: event.memoria, stato: 'proposta' as const } : message.memoria
        }))
      )
      return
    }
    if (event.type === 'done' || event.type === 'aborted') {
      if (seguita(event.conversation.id)) {
        ultimoInvio.current = null
        chiudiRisposta()
      }
      setState((current) => replaceConversation(current, event.conversation))
      return
    }
    if (event.type === 'error') {
      if (event.occupato) {
        // Il messaggio non è entrato: torna nel riquadro e si segue la risposta che c'è.
        const invio = ultimoInvio.current
        ultimoInvio.current = null
        chiudiRisposta()
        if (invio) {
          setDraft(invio.text)
          setFoto(invio.image)
          setDocumenti(invio.documenti)
        }
        setAvviso(event.message)
        riallinea()
        return
      }
      if (seguita(event.conversationId)) chiudiRisposta()
      if (event.perso && ultimoInvio.current) {
        const invio = ultimoInvio.current
        ultimoInvio.current = null
        attesaRef.current = invio
        setAttesa(true)
        setDraft(invio.text)
        setFoto(invio.image)
        setDocumenti(invio.documenti)
        setScollegato(true)
        return
      }
      if (window.lume.kind === 'remote' && /Non raggiungo|si è interrotta/.test(event.message)) {
        setScollegato(true)
      }
      if (event.conversation) {
        setState((current) => replaceConversation(current, event.conversation!))
        return
      }
      setState((current) => patchMessage(current, event.conversationId, event.messageId, (message) => ({ ...message, error: event.message })))
    }
  }

  useEffect(() => {
    if (paginaPronta || scollegato) chiudiAvvio()
  }, [paginaPronta, scollegato])

  const prove = useProve(state?.conversations, state?.settings.quaderni)

  // La prima volta, senza ancora niente di scritto, si parte dalla lista di controllo.
  useEffect(() => {
    if (!state || primoAvvio.current) return
    primoAvvio.current = true
    if (!window.lume.preparazione || localStorage.getItem('lume-preparata')) return
    if (state.conversations.every((chat) => chat.messages.length === 0)) setFoglio('preparazione')
  }, [state])

  function chiudiPreparazione() {
    localStorage.setItem('lume-preparata', '1')
    setFoglio(null)
    void window.lume.ollamaStatus().then(setStatus)
  }

  function salvaImpostazioni(patch: Partial<Settings>) {
    void window.lume.saveSettings(patch).then(mergeSnapshot)
  }

  function apriImpostazioni() {
    setMenu(false)
    setFoglio(null)
    void window.lume
      .getState()
      .then(mergeSnapshot)
      .finally(() => setSettingsOpen(true))
  }

  const active = state?.conversations.find((conversation) => conversation.id === state.activeId) ?? null

  async function send(
    text?: string,
    source?: PersistedState,
    image?: string | null,
    documentiAllegati?: Documento[] | null,
    versioni?: Versione[]
  ) {
    const allegata = image === undefined ? foto : image
    const docs = documentiAllegati === undefined ? documenti : documentiAllegati || []
    const content = (text ?? draft).trim()
    const base = source ?? state
    if ((!content && !allegata && !docs.length) || streaming || !base) return
    let conversation = base.conversations.find((item) => item.id === base.activeId) ?? null
    if (!conversation) {
      const snapshot = await window.lume.createConversation()
      conversation = snapshot.conversations[0] ?? null
      if (conversation) setState(snapshot)
    }
    if (!conversation) return
    const mode = conversation?.mode ?? idleMode
    const webSearch = conversation?.webSearch ?? idleSearch
    const model = conversation?.model || base.settings.defaultModel
    const userId = nuovoId()
    const assistantId = nuovoId()
    const conversationId = conversation.id
    setDraft('')
    setFoto(null)
    setDocumenti([])
    setSuggerimento('')
    setAttesa(false)
    attesaRef.current = null
    ultimoInvio.current = { text: content, image: allegata, documenti: docs }
    setAvviso('')
    streamingRef.current = { conversationId, messageId: assistantId }
    setStreaming({ conversationId, messageId: assistantId })
    setActivity('Attendo il modello…')
    setState((current) => {
      const origin = source ?? current
      if (!origin) return current
      const exists = origin.conversations.some((item) => item.id === conversationId)
      const list = exists ? origin.conversations : [conversation, ...origin.conversations]
      return {
        ...(current ?? origin),
        settings: origin.settings,
        activeId: conversationId,
        conversations: list.map((item) =>
          item.id === conversationId
            ? {
                ...item,
                mode,
                model,
                webSearch,
                title: item.title === 'Nuova chat' ? (content || docs[0]?.nome || 'Foto').replace(/\s+/g, ' ').trim().slice(0, 48) : item.title,
                messages: [
                  ...item.messages,
                  {
                    id: userId,
                    role: 'user' as const,
                    content,
                    image: allegata || undefined,
                    ...conDocumenti(docs)
                  },
                  {
                    id: assistantId,
                    role: 'assistant' as const,
                    content: '',
                    traces: [],
                    versioni: versioni?.length ? versioni : undefined
                  }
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
      image: allegata || undefined,
      documenti: docs.length ? docs : undefined,
      versioni: versioni?.length ? versioni : undefined,
      mode,
      model,
      webSearch
    })
  }

  async function digestOggi() {
    // Se il Mac l'ha già preparato stamattina, si apre quello.
    const pronto = state?.conversations.find((chat) => chat.digestDel === giornoLocale())
    if (pronto) {
      setMenu(false)
      await mutate(() => window.lume.setActive(pronto.id))
      return
    }
    if (streaming) return
    let id = active?.id && active.messages.length === 0 ? active.id : null
    if (!id) {
      const created = await window.lume.createConversation()
      id = created.activeId
    }
    if (!id) return
    const snapshot = await window.lume.patchConversation(id, { mode: 'digest', webSearch: true })
    setState(snapshot)
    const quaderno = snapshot.settings.quaderni.find((item) => item.id === (snapshot.conversations.find((chat) => chat.id === id)?.quadernoId || snapshot.settings.quadernoId))
    setDraft(richiestaDigest(Boolean(quaderno?.fonti?.trim())))
    setMenu(false)
  }

  async function unload() {
    if (!state || streaming || unloading) return
    const model = active?.model || state.settings.defaultModel
    if (!model) return
    setUnloading(true)
    try {
      setStatus(await window.lume.unloadModel(model))
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      setStatus((current) =>
        current ? { ...current, error: message } : { online: false, models: [], loaded: [], error: message }
      )
    } finally {
      setUnloading(false)
    }
  }

  async function editLast() {
    if (!active || streaming) return
    const result = await window.lume.rewindLastTurn(active.id)
    setState(result.state)
    setDraft(result.text || '')
    setFoto(result.image)
    setDocumenti(documentiDi(result))
  }

  async function retryLast() {
    if (!active || streaming) return
    const ultima = [...active.messages].reverse().find((message) => message.role === 'assistant')
    const tenute = [
      ...(ultima?.versioni || []),
      ultima && (ultima.content || ultima.error)
        ? { content: ultima.content, thinking: ultima.thinking, traces: ultima.traces, error: ultima.error }
        : null
    ].filter((item): item is Versione => Boolean(item && (item.content || item.error))).slice(-2)
    const result = await window.lume.rewindLastTurn(active.id)
    const docs = documentiDi(result)
    if (!result.text && !result.image && !docs.length) {
      setState(result.state)
      return
    }
    await send(result.text || '', result.state, result.image, docs, tenute)
  }

  async function riprovaMac() {
    setRiprovo(true)
    const url = await cercaServer()
    if (!url) {
      setRiprovo(false)
      setScollegato(true)
      return
    }
    ricordaServer(url)
    try {
      const snapshot = await window.lume.getState()
      mancati.current = 0
      setScollegato(false)
      inviaAttesa.current(snapshot)
      setStatus(await window.lume.ollamaStatus())
    } catch {
      setScollegato(true)
    } finally {
      setRiprovo(false)
    }
  }

  async function compatta() {
    if (!active || streaming || compattando) return
    setCompattaErrore('')
    setCompattando(true)
    setActivity('Riassumo la chat…')
    try {
      const result = await window.lume.compattaChat(active.id)
      mergeSnapshot(result.state)
      if (!result.ok) setCompattaErrore(result.errore || 'Non riesco a riassumere.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Non riesco a riassumere.'
      if (window.lume.kind === 'remote' && /Non raggiungo|si è interrotta/.test(message)) setScollegato(true)
      else setCompattaErrore(message)
    } finally {
      setCompattando(false)
      setActivity('')
    }
  }

  async function nuovaChat() {
    const corrente = state?.conversations.find((item) => item.id === state.activeId) ?? null
    if (!corrente || corrente.messages.length === 0) return
    setCercaPronta('')
    setSuggerimento('')
    setMenu(false)
    await mutate(() => window.lume.createConversation())
  }

  /** Una prova parte in una chat vuota, con la richiesta già scritta: la manda chi prova. */
  async function faiProva(prova: Prova) {
    setFoglio(null)
    setMenu(false)
    if (!prova.richiesta) {
      apriImpostazioni()
      return
    }
    let id = active && active.messages.length === 0 ? active.id : null
    if (!id) {
      const creata = await window.lume.createConversation()
      mergeSnapshot(creata)
      id = creata.activeId
    }
    if (!id) return
    await mutate(() => window.lume.patchConversation(id, { mode: 'chat', webSearch: Boolean(prova.web) }))
    setDraft(prova.richiesta)
    setFoto(null)
    setDocumenti([])
    setSuggerimento(prova.aiuto || 'La richiesta è già scritta: premi invio.')
  }
  nuovaChatRef.current = () => {
    void nuovaChat()
  }

  async function memoria(tieni: boolean) {
    if (!active || streaming) return
    const message = [...active.messages].reverse().find((item) => item.role === 'assistant' && item.memoria?.stato === 'proposta')
    if (!message) return
    mergeSnapshot(await window.lume.decidiMemoria(active.id, message.id, tieni))
  }

  async function mutate(run: () => Promise<PersistedState>) {
    mergeSnapshot(await run())
  }

  inviaAttesa.current = (snapshot) => {
    const pending = attesaRef.current
    if (pending && !streamingRef.current) {
      attesaRef.current = null
      invioPartito.current = true
      setAttesa(false)
      void send(pending.text, snapshot, pending.image, pending.documenti)
      return
    }
    if (invioPartito.current) return
    setState(snapshot)
    adotta(snapshot)
  }

  if (scollegato && window.lume.kind === 'remote') {
    return <MacAssente riprovo={riprovo} attesa={attesa} onRiprova={() => void riprovaMac()} />
  }

  if (!state) {
    return <div className="grid h-full place-items-center text-sm text-white/50">Apro Lume…</div>
  }

  const quaderniPronti = normalizzaQuaderni({
    nota: state.settings.nota,
    quaderni: state.settings.quaderni,
    quadernoId: state.settings.quadernoId
  })
  const impostazioni = { ...state.settings, ...quaderniPronti }
  const model = active?.model || impostazioni.defaultModel
  const nomeQuaderno =
    quaderniPronti.quaderni.find((quaderno) => quaderno.id === (active?.quadernoId || quaderniPronti.quadernoId))?.nome ||
    'Personale'

  const stretto = window.matchMedia('(max-width: 767px)').matches
  const aperto = stretto ? (trascina ?? (menu ? 1 : 0)) : 1

  return (
    <Tooltip.Provider delayDuration={350}>
    <div ref={shell} className="flex h-full">
      <div className="menu-presa" aria-hidden="true" />
      <button
        type="button"
        className={`phone-shade md:hidden ${trascina != null ? 'is-dragging' : ''}`}
        style={{ opacity: aperto, pointerEvents: aperto > 0 ? 'auto' : 'none' }}
        aria-label="Chiudi conversazioni"
        tabIndex={aperto > 0 ? 0 : -1}
        onClick={() => setMenu(false)}
      />
      <div
        className={`phone-drawer md:static md:inset-auto md:z-auto md:flex ${trascina != null ? 'is-dragging' : ''}`}
        style={
          stretto
            ? { transform: `translateX(${(aperto - 1) * 100}%)`, pointerEvents: aperto > 0 ? 'auto' : 'none' }
            : undefined
        }
        aria-hidden={stretto ? aperto === 0 : undefined}
      >
        <Sidebar
          quaderni={impostazioni.quaderni}
          quadernoId={impostazioni.quadernoId}
          onQuaderno={(id) => void window.lume.saveSettings({ quadernoId: id }).then(mergeSnapshot)}
          conversations={state.conversations}
          activeId={state.activeId}
          status={status}
          model={model}
          streamingConversationId={streaming?.conversationId ?? null}
          onNew={() => void nuovaChat()}
          onSelect={(id, cerca) => {
            setCercaPronta(cerca || '')
            setSuggerimento('')
            setMenu(false)
            void mutate(() => window.lume.setActive(id))
          }}
          onRename={(id, title) => void mutate(() => window.lume.renameConversation(id, title))}
          onDelete={(id) => void mutate(() => window.lume.deleteConversation(id))}
          onFissa={(id, fissata) => void mutate(() => window.lume.fissaConversazione(id, fissata))}
          onDigest={() => void digestOggi()}
          onUnload={() => void unload()}
          unloading={unloading}
          onOpenSettings={apriImpostazioni}
          proveFatte={prove.fatte.size}
          onProve={() => {
            setMenu(false)
            setFoglio('prove')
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
                model: impostazioni.defaultModel,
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
        image={foto}
        onImage={setFoto}
        documenti={documenti}
        onDocumenti={setDocumenti}
        cercaIniziale={cercaPronta}
        quadernoNome={nomeQuaderno}
        busy={streaming !== null || compattando}
        activity={compattando || (streaming && streaming.conversationId === (active?.id ?? '')) ? activity : ''}
        onCompatta={() => void compatta()}
        compattaErrore={compattaErrore}
        avviso={avviso}
        suggerimento={suggerimento}
        onSistema={window.lume.preparazione ? () => setFoglio('preparazione') : undefined}
        numCtx={impostazioni.numCtx}
        esterno={servizioEsterno(impostazioni)}
        streamingMessageId={streaming && streaming.conversationId === active?.id ? streaming.messageId : null}
        onSend={(text) => void send(text)}
        onSeguito={(text) => void send(text, undefined, null, null)}
        onCitazione={(text) => void send(text, undefined, null, null)}
        onMemoria={(tieni) => void memoria(tieni)}
        onNew={() => void nuovaChat()}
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
        think={impostazioni.think}
        onThink={(think) => {
          void window.lume.saveSettings({ think }).then(mergeSnapshot)
        }}
        onEditLast={() => void editLast()}
        onRetryLast={() => void retryLast()}
        onDigest={() => void digestOggi()}
      />
      <AggiornaPagina occupata={streaming != null} />
      {settingsOpen && (
        <SettingsModal
          initial={impostazioni}
          onClose={() => setSettingsOpen(false)}
          onSave={(settings) => {
            void window.lume.saveSettings(settings).then((snapshot) => {
              mergeSnapshot(snapshot)
              setSettingsOpen(false)
              void window.lume.ollamaStatus().then(setStatus)
            })
          }}
          onImported={(snapshot) => {
            mergeSnapshot(snapshot)
            setSettingsOpen(false)
          }}
          onControlla={
            window.lume.preparazione
              ? () => {
                  setSettingsOpen(false)
                  setFoglio('preparazione')
                }
              : undefined
          }
        />
      )}
      {foglio === 'preparazione' && (
        <Preparazione settings={impostazioni} onSettings={salvaImpostazioni} onClose={chiudiPreparazione} />
      )}
      {foglio === 'prove' && (
        <PrimeProve
          fatte={prove.fatte}
          settings={impostazioni}
          onSettings={salvaImpostazioni}
          onCollegato={prove.collegato}
          onProva={(prova) => void faiProva(prova)}
          onControlla={window.lume.preparazione ? () => setFoglio('preparazione') : undefined}
          onClose={() => setFoglio(null)}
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
