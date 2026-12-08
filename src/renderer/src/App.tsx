import { useEffect, useRef, useState } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { normalizeNotebooks, projectsOf } from '../../shared/notebooks'
import { stayOn } from '../../shared/keepActiveChat'
import { externalService } from '../../shared/modelLocation'
import { linguaDa } from '../../shared/lingue/index'
import { needsWarning, expiringChats, expiryMark } from '../../shared/retention'
import type { Attachment, Mode, OllamaStatus, PersistedState, Settings } from '../../shared/types'
import { AppSheets } from './app/AppSheets'
import type { Attesa } from './app/conversationState'
import type { Sheet } from './app/sheet'
import { useChatActions } from './app/useChatActions'
import { useConnection } from './app/useConnection'
import { useReplyEvents } from './app/useReplyEvents'
import { useSend } from './app/useSend'
import { useSwipeMenu } from './app/useSwipeMenu'
import { AggiornaPagina } from './components/phone/AggiornaPagina'
import { AvvisoScadenza } from './components/sidebar/AvvisoScadenza'
import { leggiViste, segnaViste } from './components/sidebar/seenExpiries'
import { MacAssente } from './components/onboarding/MacAssente'
import { ChatPane } from './components/chat/ChatPane'
import { useProve } from './components/onboarding/PrimeProve'
import { closeSplash } from './splash'
import { LanguageContext } from './language'
import { Sidebar } from './components/sidebar/Sidebar'

/**
 * The whole screen once access is settled: the sidebar, the chat and what opens over them.
 * It holds the state shared by those parts; the logic lives in the hooks of `app/`.
 * With no props. Shows a waiting line while loading, and `MacAssente` if a browser loses the computer.
 */
export default function App() {
  const [state, setState] = useState<PersistedState | null>(null)
  const [status, setStatus] = useState<OllamaStatus | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [foglio, setFoglio] = useState<Sheet>(null)
  const [scadenzeViste, setScadenzeViste] = useState(leggiViste)
  const [suggerimento, setSuggerimento] = useState('')
  // The first-run check happens only once.
  const primoAvvio = useRef(false)
  const [draft, setDraft] = useState('')
  const [foto, setFoto] = useState<string | null>(null)
  const [documenti, setDocumenti] = useState<Attachment[]>([])
  // A message is waiting for the computer to come back.
  const [attesa, setAttesa] = useState(false)
  const [cercaPronta, setCercaPronta] = useState('')
  // Mode and web search chosen before the chat exists.
  const [idleMode, setIdleMode] = useState<Mode>('chat')
  const [idleSearch, setIdleSearch] = useState(true)
  const [scollegato, setScollegato] = useState(false)
  const settingsRef = useRef(settingsOpen)
  /** The project whose instructions are being looked at; empty string for a new one. */
  const [progetto, setProgetto] = useState<string | null>(null)
  // True while anything is open over the chat: then Esc and swipes are not for the chat.
  settingsRef.current = settingsOpen || foglio !== null || progetto !== null
  // The hooks below are subscribed once or need each other, so they talk through refs:
  // the message just sent, the one waiting to be sent again, and whether that one has left.
  const ultimoInvio = useRef<Attesa | null>(null)
  const attesaRef = useRef<Attesa | null>(null)
  const invioPartito = useRef(false)
  // These three are filled in further down, when what they need exists.
  const inviaAttesa = useRef<(snapshot: PersistedState) => void>(() => undefined)
  const nuovaChatRef = useRef<() => void>(() => undefined)
  const apriRef = useRef<(id: string) => void>(() => undefined)
  const compattandoRef = useRef(false)

  const {
    avviso,
    setAvviso,
    streaming,
    setStreaming,
    streamingRef,
    activity,
    setActivity,
    frame,
    mergeSnapshot,
    adotta,
    applyEvent
  } = useReplyEvents({
    setState,
    setDraft,
    setFoto,
    setDocumenti,
    setAttesa,
    setScollegato,
    ultimoInvio,
    attesaRef,
    invioPartito
  })

  const paginaPronta = state !== null
  const { menu, setMenu, trascina, shell } = useSwipeMenu(paginaPronta, settingsRef)
  const { riprovo, riprovaMac } = useConnection({
    setState,
    setStatus,
    setSettingsOpen,
    setScollegato,
    adotta,
    applyEvent,
    frame,
    inviaAttesa,
    nuovaChatRef,
    apriRef
  })

  // Esc stops the answer. An open sheet, menu or field closes first: Esc is theirs.
  useEffect(() => {
    /** Stops the answer or the summary when Esc belongs to nobody else. */
    const tasto = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
      if (settingsRef.current || event.target instanceof HTMLInputElement) return
      if (streamingRef.current || compattandoRef.current) window.lume.stopChat()
    }
    window.addEventListener('keydown', tasto)
    return () => window.removeEventListener('keydown', tasto)
  }, [])

  useEffect(() => {
    if (paginaPronta || scollegato) closeSplash()
  }, [paginaPronta, scollegato])

  const prove = useProve(state?.conversations, state?.settings.quaderni)

  // The first time starts from the two questions, then the checklist. The computer says whether it is
  // a first time: the checklist alone also opens as long as nothing has been written.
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

  /** Records that the first-run questions were answered and goes on to the checklist. */
  function fineScelte() {
    void window.lume.preparazione?.sceltaFatta()
    setFoglio('preparazione')
  }

  /** Closes the checklist for good and reads the model status again. */
  function chiudiPreparazione() {
    localStorage.setItem('lume-preparata', '1')
    setFoglio(null)
    void window.lume.ollamaStatus().then(setStatus)
  }

  /**
   * Saves some settings and shows the result.
   *
   * @param patch Only the settings that change.
   */
  function salvaImpostazioni(patch: Partial<Settings>) {
    void window.lume.saveSettings(patch).then(mergeSnapshot)
  }

  /** Opens the settings with fresh values: another device may have changed them. */
  function apriImpostazioni() {
    setMenu(false)
    setFoglio(null)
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
    foto,
    setFoto,
    documenti,
    setDocumenti,
    idleMode,
    idleSearch,
    streaming,
    setStreaming,
    streamingRef,
    setActivity,
    setAvviso,
    setAttesa,
    setSuggerimento,
    attesaRef,
    ultimoInvio,
    mergeSnapshot
  })
  const {
    unloading,
    unload,
    compattando,
    compattaErrore,
    compatta,
    eliminata,
    setEliminata,
    elimina,
    annullaElimina,
    nuovaChat,
    salvaProgetto,
    eliminaProgetto,
    faiProva,
    memoria,
    mutate
  } = useChatActions({
    state,
    active,
    streaming,
    setStatus,
    setActivity,
    setScollegato,
    setMenu,
    setFoglio,
    setProgetto,
    setCercaPronta,
    setSuggerimento,
    setDraft,
    setFoto,
    setDocumenti,
    apriImpostazioni,
    mergeSnapshot
  })
  compattandoRef.current = compattando
  nuovaChatRef.current = () => {
    void nuovaChat()
  }
  // From a click on the notification of an automation.
  apriRef.current = (id) => {
    setMenu(false)
    void mutate(() => window.lume.setActive(id), true)
  }

  // After a reconnection: send the waiting message in its own chat, otherwise just catch up.
  inviaAttesa.current = (snapshot) => {
    const pending = attesaRef.current
    if (pending && !streamingRef.current) {
      attesaRef.current = null
      invioPartito.current = true
      setAttesa(false)
      void send(pending.text, stayOn(snapshot, pending.conversationId), pending.image, pending.documenti)
      return
    }
    if (invioPartito.current) return
    setState((current) => stayOn(snapshot, current?.activeId))
    adotta(snapshot)
  }

  if (scollegato && window.lume.kind === 'remote') {
    return <MacAssente riprovo={riprovo} attesa={attesa} onRiprova={() => void riprovaMac()} />
  }

  if (!state) {
    return <div className="grid h-full place-items-center text-sm text-white/50">Apro Fioca…</div>
  }

  const quaderniPronti = normalizeNotebooks({
    nota: state.settings.nota,
    quaderni: state.settings.quaderni,
    quadernoId: state.settings.quadernoId
  })
  const impostazioni = { ...state.settings, ...quaderniPronti }
  const model = active?.model || impostazioni.defaultModel
  const progettoAttivo = projectsOf(quaderniPronti.quaderni).find((quaderno) => quaderno.id === active?.quadernoId)
  const scadenze = expiringChats(state.conversations, impostazioni.retentionDays)
  const fissate = state.conversations.filter((chat) => chat.fissata).length

  // On a narrow screen the sidebar is a drawer: `aperto` goes from 0, closed, to 1, open.
  const stretto = window.matchMedia('(max-width: 767px)').matches
  const aperto = stretto ? (trascina ?? (menu ? 1 : 0)) : 1

  return (
    <LanguageContext.Provider value={linguaDa(impostazioni.lingua, navigator.language)}>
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
          // A computer not yet updated does not send the list: then the entry is not there.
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
          // Before the first message there is no chat yet: show an empty one with the choices made so far.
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
        esterno={externalService(impostazioni, model, status?.remoti)}
        scadenza={
          needsWarning(scadenze, scadenzeViste) ? (
            <AvvisoScadenza
              lista={scadenze}
              fissate={fissate}
              onGuarda={() => setFoglio('scadenze')}
              onVaBene={() => {
                const segni = scadenze.map(({ chat }) => expiryMark(chat))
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
      />
      <AggiornaPagina occupata={streaming != null} />
      <AppSheets
        state={state}
        impostazioni={impostazioni}
        foglio={foglio}
        setFoglio={setFoglio}
        settingsOpen={settingsOpen}
        setSettingsOpen={setSettingsOpen}
        progetto={progetto}
        setProgetto={setProgetto}
        eliminata={eliminata}
        setEliminata={setEliminata}
        annullaElimina={annullaElimina}
        salvaProgetto={salvaProgetto}
        eliminaProgetto={eliminaProgetto}
        scadenze={scadenze}
        fissate={fissate}
        streaming={streaming}
        prove={prove}
        setStatus={setStatus}
        setCercaPronta={setCercaPronta}
        setSuggerimento={setSuggerimento}
        setMenu={setMenu}
        mutate={mutate}
        mergeSnapshot={mergeSnapshot}
        salvaImpostazioni={salvaImpostazioni}
        fineScelte={fineScelte}
        chiudiPreparazione={chiudiPreparazione}
        faiProva={faiProva}
      />
    </div>
    </Tooltip.Provider>
    </LanguageContext.Provider>
  )
}
