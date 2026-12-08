import { useCallback, useEffect, useRef, useState } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { normalizzaQuaderni, progettiDi, quadernoBase } from '../../shared/quaderni'
import { conDocumenti, documentiDi } from '../../shared/allegati'
import { mettiVoce, unisciPezzo } from '../../shared/pezzi'
import { giornoLocale, richiestaDigest } from '../../shared/digest'
import { restaSu } from '../../shared/schermo'
import { servizioEsterno } from '../../shared/modello'
import { daAvvisare, inScadenza, segnoScadenza } from '../../shared/archivio'
import type { Prova } from '../../shared/prove'
import type { ChatEvent, Conversation, Documento, Mode, OllamaStatus, PersistedState, Settings, Versione } from '../../shared/types'
import { AggiornaPagina } from './components/AggiornaPagina'
import { AvvisoScadenza, ChatInScadenza, leggiViste, segnaViste } from './components/Scadenze'
import { ChatEliminata } from './components/ChatEliminata'
import { MacAssente } from './components/Accesso'
import { ChatPane } from './components/ChatPane'
import { Preparazione } from './components/Preparazione'
import { PrimeScelte } from './components/PrimeScelte'
import { ProgettoFoglio, type DatiProgetto } from './components/ProgettoFoglio'
import { AutomazioniFoglio } from './components/AutomazioniFoglio'
import { nuovoId } from './nuovoId'
import { PrimeProve, useProve } from './components/PrimeProve'
import { allegaLetti } from './dalComputer'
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
type Attesa = { conversationId: string; text: string; image: string | null; documenti: Documento[] }

export default function App() {
  const [state, setState] = useState<PersistedState | null>(null)
  const [status, setStatus] = useState<OllamaStatus | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [foglio, setFoglio] = useState<'scelte' | 'preparazione' | 'prove' | 'automazioni' | 'scadenze' | null>(null)
  const [scadenzeViste, setScadenzeViste] = useState(leggiViste)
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
  /** Il progetto di cui si guardano le istruzioni; stringa vuota per uno nuovo. */
  const [progetto, setProgetto] = useState<string | null>(null)
  /** L'ultima chat eliminata, finché si può ancora annullare. */
  const [eliminata, setEliminata] = useState<{ id: string; aperta: boolean } | null>(null)
  settingsRef.current = settingsOpen || foglio !== null || progetto !== null
  const frame = useRef(0)
  const streamingRef = useRef(streaming)
  streamingRef.current = streaming
  const mancati = useRef(0)
  const ultimoInvio = useRef<Attesa | null>(null)
  const attesaRef = useRef<Attesa | null>(null)
  const invioPartito = useRef(false)
  const inviaAttesa = useRef<(snapshot: PersistedState) => void>(() => undefined)
  const nuovaChatRef = useRef<() => void>(() => undefined)
  const apriRef = useRef<(id: string) => void>(() => undefined)
  const guardandoRef = useRef(false)
  const compattandoRef = useRef(false)
  compattandoRef.current = compattando

  /** `apri`: la chat da mostrare. Senza, si resta su quella che si sta guardando. */
  const mergeSnapshot = useCallback((snapshot: PersistedState, apri?: string | null) => {
    setState((current) => {
      const visto = restaSu(snapshot, apri ?? current?.activeId)
      const live = streamingRef.current
      if (!current || !live) return visto
      return {
        ...visto,
        conversations: visto.conversations.map((conversation) => {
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
      if (command.startsWith('apri:')) apriRef.current(command.slice('apri:'.length))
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
        setState((current) => restaSu(snapshot, current?.activeId))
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
    if (event.type === 'cambiato') {
      void window.lume
        .getState()
        .then(mergeSnapshot)
        .catch(() => undefined)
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
      setState((current) => {
        const nuovo = patchMessage(current, event.conversationId, event.messageId, (message) => ({
          ...message,
          seguiti: event.seguiti,
          memoria: event.memoria.length ? { righe: event.memoria, stato: 'proposta' as const } : message.memoria
        }))
        if (!nuovo || !event.titolo) return nuovo
        const titolo = event.titolo
        return {
          ...nuovo,
          conversations: nuovo.conversations.map((conversation) =>
            conversation.id === event.conversationId ? { ...conversation, title: titolo } : conversation
          )
        }
      })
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

  // Esc ferma la risposta. Un foglio, un menu o un campo aperto si chiudono prima: Esc è loro.
  useEffect(() => {
    const tasto = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
      if (settingsRef.current || event.target instanceof HTMLInputElement) return
      if (streamingRef.current || compattandoRef.current) window.lume.stopChat()
    }
    window.addEventListener('keydown', tasto)
    return () => window.removeEventListener('keydown', tasto)
  }, [])

  useEffect(() => {
    if (paginaPronta || scollegato) chiudiAvvio()
  }, [paginaPronta, scollegato])

  const prove = useProve(state?.conversations, state?.settings.quaderni)

  // La prima volta si parte dalle due domande, poi dalla lista di controllo. Se è una prima volta
  // lo dice il computer: la lista da sola si apre anche finché non si è scritto niente.
  useEffect(() => {
    if (!state || primoAvvio.current) return
    primoAvvio.current = true
    const preparazione = window.lume.preparazione
    if (!preparazione) return
    const daControllare = !localStorage.getItem('lume-preparata') && state.conversations.every((chat) => chat.messages.length === 0)
    void preparazione
      .primaVolta()
      .catch(() => false)
      .then((prima) => {
        if (prima) setFoglio('scelte')
        else if (daControllare) setFoglio('preparazione')
      })
  }, [state])

  function fineScelte() {
    void window.lume.preparazione?.sceltaFatta()
    setFoglio('preparazione')
  }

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
    let allegata = image === undefined ? foto : image
    let docs = documentiAllegati === undefined ? documenti : documentiAllegati || []
    const content = (text ?? draft).trim()
    const base = source ?? state
    if ((!content && !allegata && !docs.length) || streaming || !base) return
    // Solo da quello che si scrive nel riquadro: un suggerimento del modello non apre file.
    if (text === undefined && content && window.lume.guardaPercorsi) {
      if (guardandoRef.current) return
      guardandoRef.current = true
      try {
        const gia = { documenti: docs.map((doc) => doc.nome), foto: Boolean(allegata) }
        const modello = base.conversations.find((item) => item.id === base.activeId)?.model || base.settings.defaultModel
        const letti = await window.lume.guardaPercorsi(content, gia, modello)
        if (letti.esito === 'annulla') return
        if (letti.esito === 'errore') return setSuggerimento(letti.errore)
        if (letti.esito === 'letti') {
          const uniti = await allegaLetti(letti.elementi, allegata, docs)
          allegata = uniti.foto
          docs = uniti.documenti
        }
      } catch (error) {
        return setSuggerimento(error instanceof Error ? error.message : 'Non riesco a leggere quel file.')
      } finally {
        guardandoRef.current = false
      }
    }
    let conversation = base.conversations.find((item) => item.id === base.activeId) ?? null
    if (!conversation) {
      const snapshot = await window.lume.createConversation(quadernoBase(base.settings.quaderni).id)
      conversation = snapshot.conversations.find((item) => item.id === snapshot.activeId) ?? null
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
    ultimoInvio.current = { conversationId, text: content, image: allegata, documenti: docs }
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
      await mutate(() => window.lume.setActive(pronto.id), true)
      return
    }
    if (streaming) return
    let id = active?.id && active.messages.length === 0 ? active.id : null
    if (!id) {
      const created = await window.lume.createConversation(state ? quadernoBase(state.settings.quaderni).id : undefined)
      id = created.activeId
    }
    if (!id) return
    const snapshot = await window.lume.patchConversation(id, { mode: 'digest', webSearch: true })
    mergeSnapshot(snapshot, id)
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
    mergeSnapshot(result.state, active.id)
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
    // La risposta si rifà in questa chat, anche se un altro dispositivo intanto ne guarda un'altra.
    const base = restaSu(result.state, active.id)
    const docs = documentiDi(result)
    if (!result.text && !result.image && !docs.length) {
      setState(base)
      return
    }
    await send(result.text || '', base, result.image, docs, tenute)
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

  /** Senza progetto la chat va fuori dalle cartelle. Una chat ancora vuota si sposta: non se ne crea un'altra. */
  async function nuovaChat(progettoId?: string) {
    if (!state) return
    const dove = progettoId ?? quadernoBase(state.settings.quaderni).id
    const corrente = state.conversations.find((item) => item.id === state.activeId) ?? null
    if (!corrente && !progettoId) return
    setCercaPronta('')
    setSuggerimento('')
    setMenu(false)
    if (corrente && corrente.messages.length === 0) {
      if (corrente.quadernoId !== dove) await mutate(() => window.lume.patchConversation(corrente.id, { quadernoId: dove }))
      return
    }
    await mutate(() => window.lume.createConversation(dove), true)
  }

  async function salvaProgetto(id: string, dati: DatiProgetto) {
    if (!state) return
    const quaderni = state.settings.quaderni
    const prossimi = id
      ? quaderni.map((quaderno) => (quaderno.id === id ? { ...quaderno, ...dati } : quaderno))
      : [...quaderni, { id: nuovoId(), ...dati }]
    setProgetto(null)
    mergeSnapshot(await window.lume.saveSettings({ quaderni: prossimi }))
  }

  async function eliminaProgetto(id: string) {
    if (!state) return
    setProgetto(null)
    mergeSnapshot(await window.lume.saveSettings({ quaderni: state.settings.quaderni.filter((quaderno) => quaderno.id !== id) }))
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
      const creata = await window.lume.createConversation(state ? quadernoBase(state.settings.quaderni).id : undefined)
      mergeSnapshot(creata, creata.activeId)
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
  // Dal clic sulla notifica di un'automazione.
  apriRef.current = (id) => {
    setMenu(false)
    void mutate(() => window.lume.setActive(id), true)
  }

  async function memoria(tieni: boolean) {
    if (!active || streaming) return
    const message = [...active.messages].reverse().find((item) => item.role === 'assistant' && item.memoria?.stato === 'proposta')
    if (!message) return
    mergeSnapshot(await window.lume.decidiMemoria(active.id, message.id, tieni))
  }

  /** Con `segui` si apre la chat che l'operazione ha scelto. */
  async function mutate(run: () => Promise<PersistedState>, segui = false) {
    const snapshot = await run()
    mergeSnapshot(snapshot, segui ? snapshot.activeId : undefined)
  }

  async function elimina(id: string) {
    const aperta = state?.activeId === id
    await mutate(() => window.lume.deleteConversation(id))
    setEliminata({ id, aperta })
  }

  async function annullaElimina() {
    if (!eliminata) return
    const { id, aperta } = eliminata
    setEliminata(null)
    await mutate(() => window.lume.ripristinaConversazione(id))
    if (aperta) await mutate(() => window.lume.setActive(id), true)
  }

  inviaAttesa.current = (snapshot) => {
    const pending = attesaRef.current
    if (pending && !streamingRef.current) {
      attesaRef.current = null
      invioPartito.current = true
      setAttesa(false)
      void send(pending.text, restaSu(snapshot, pending.conversationId), pending.image, pending.documenti)
      return
    }
    if (invioPartito.current) return
    setState((current) => restaSu(snapshot, current?.activeId))
    adotta(snapshot)
  }

  if (scollegato && window.lume.kind === 'remote') {
    return <MacAssente riprovo={riprovo} attesa={attesa} onRiprova={() => void riprovaMac()} />
  }

  if (!state) {
    return <div className="grid h-full place-items-center text-sm text-white/50">Apro Fioca…</div>
  }

  const quaderniPronti = normalizzaQuaderni({
    nota: state.settings.nota,
    quaderni: state.settings.quaderni,
    quadernoId: state.settings.quadernoId
  })
  const impostazioni = { ...state.settings, ...quaderniPronti }
  const model = active?.model || impostazioni.defaultModel
  const progettoAttivo = progettiDi(quaderniPronti.quaderni).find((quaderno) => quaderno.id === active?.quadernoId)
  const scadenze = inScadenza(state.conversations, impostazioni.retentionDays)
  const fissate = state.conversations.filter((chat) => chat.fissata).length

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
          onNewIn={(id) => void nuovaChat(id)}
          onProgetto={(id) => {
            setMenu(false)
            setProgetto(id)
          }}
          onSposta={(id, quadernoId) => void mutate(() => window.lume.patchConversation(id, { quadernoId }))}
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
            void mutate(() => window.lume.setActive(id), true)
          }}
          onRename={(id, title) => void mutate(() => window.lume.renameConversation(id, title))}
          onDelete={(id) => void elimina(id)}
          onFissa={(id, fissata) => void mutate(() => window.lume.fissaConversazione(id, fissata))}
          onDigest={() => void digestOggi()}
          // Un computer non ancora aggiornato non manda l'elenco: allora la voce non c'è.
          onAutomazioni={
            state.automazioni
              ? () => {
                  setMenu(false)
                  setFoglio('automazioni')
                  void window.lume.getState().then(mergeSnapshot).catch(() => undefined)
                }
              : undefined
          }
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
        quadernoNome={progettoAttivo && `Progetto ${progettoAttivo.nome}`}
        busy={streaming !== null || compattando}
        activity={compattando || (streaming && streaming.conversationId === (active?.id ?? '')) ? activity : ''}
        onCompatta={() => void compatta()}
        compattaErrore={compattaErrore}
        avviso={avviso}
        suggerimento={suggerimento}
        onSistema={window.lume.preparazione ? () => setFoglio('preparazione') : undefined}
        numCtx={impostazioni.numCtx}
        esterno={servizioEsterno(impostazioni, model, status?.remoti)}
        scadenza={
          daAvvisare(scadenze, scadenzeViste) ? (
            <AvvisoScadenza
              lista={scadenze}
              fissate={fissate}
              onGuarda={() => setFoglio('scadenze')}
              onVaBene={() => {
                const segni = scadenze.map(({ chat }) => segnoScadenza(chat))
                segnaViste(segni)
                setScadenzeViste(segni)
              }}
            />
          ) : undefined
        }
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
      {eliminata && (
        <ChatEliminata key={eliminata.id} onAnnulla={() => void annullaElimina()} onFine={() => setEliminata(null)} />
      )}
      {settingsOpen && (
        <SettingsModal
          initial={impostazioni}
          onClose={() => setSettingsOpen(false)}
          onSave={(settings) => {
            // Un telefono può aver cambiato i progetti mentre il foglio era aperto: da qui si salva solo il resto.
            const mio = quadernoBase(settings.quaderni || impostazioni.quaderni)
            const quaderni = impostazioni.quaderni.map((quaderno) => (quaderno.id === mio.id ? mio : quaderno))
            void window.lume.saveSettings({ ...settings, quaderni }).then((snapshot) => {
              mergeSnapshot(snapshot)
              setSettingsOpen(false)
              void window.lume.ollamaStatus().then(setStatus)
            })
          }}
          onImported={(snapshot) => {
            mergeSnapshot(snapshot, snapshot.activeId)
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
      {progetto !== null && (
        <ProgettoFoglio
          key={progetto}
          progetto={impostazioni.quaderni.find((quaderno) => quaderno.id === progetto) ?? null}
          onSave={(dati) => void salvaProgetto(progetto, dati)}
          onDelete={() => void eliminaProgetto(progetto)}
          onClose={() => setProgetto(null)}
        />
      )}
      {foglio === 'scadenze' && (
        <ChatInScadenza
          lista={scadenze}
          fissate={fissate}
          onApri={(id) => {
            setFoglio(null)
            setCercaPronta('')
            setSuggerimento('')
            setMenu(false)
            void mutate(() => window.lume.setActive(id), true)
          }}
          onFissa={(id) => void mutate(() => window.lume.fissaConversazione(id, true))}
          onClose={() => setFoglio(null)}
        />
      )}
      {foglio === 'automazioni' && (
        <AutomazioniFoglio
          automazioni={state.automazioni ?? []}
          quaderni={impostazioni.quaderni}
          soloGuardare={window.lume.kind === 'remote' && !impostazioni.richiediCodice}
          occupata={streaming !== null}
          onStato={mergeSnapshot}
          onApri={(chatId, snapshot) => {
            setFoglio(null)
            setCercaPronta('')
            setSuggerimento('')
            mergeSnapshot(snapshot, chatId)
            void mutate(() => window.lume.setActive(chatId), true)
          }}
          onClose={() => setFoglio(null)}
        />
      )}
      {foglio === 'scelte' && <PrimeScelte settings={impostazioni} onSettings={salvaImpostazioni} onFine={fineScelte} />}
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
