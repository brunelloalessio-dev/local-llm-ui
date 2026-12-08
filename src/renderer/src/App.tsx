import { useEffect, useRef, useState } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { normalizzaQuaderni, progettiDi } from '../../shared/quaderni'
import { restaSu } from '../../shared/schermo'
import { servizioEsterno } from '../../shared/modello'
import { linguaDa } from '../../shared/lingue/index'
import { daAvvisare, inScadenza, segnoScadenza } from '../../shared/archivio'
import type { Documento, Mode, OllamaStatus, PersistedState, Settings } from '../../shared/types'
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
import { chiudiAvvio } from './avvio'
import { LinguaContext } from './lingua'
import { Sidebar } from './components/sidebar/Sidebar'

export default function App() {
  const [state, setState] = useState<PersistedState | null>(null)
  const [status, setStatus] = useState<OllamaStatus | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [foglio, setFoglio] = useState<Sheet>(null)
  const [scadenzeViste, setScadenzeViste] = useState(leggiViste)
  const [suggerimento, setSuggerimento] = useState('')
  const primoAvvio = useRef(false)
  const [draft, setDraft] = useState('')
  const [foto, setFoto] = useState<string | null>(null)
  const [documenti, setDocumenti] = useState<Documento[]>([])
  const [attesa, setAttesa] = useState(false)
  const [cercaPronta, setCercaPronta] = useState('')
  const [idleMode, setIdleMode] = useState<Mode>('chat')
  const [idleSearch, setIdleSearch] = useState(true)
  const [scollegato, setScollegato] = useState(false)
  const settingsRef = useRef(settingsOpen)
  /** Il progetto di cui si guardano le istruzioni; stringa vuota per uno nuovo. */
  const [progetto, setProgetto] = useState<string | null>(null)
  settingsRef.current = settingsOpen || foglio !== null || progetto !== null
  const ultimoInvio = useRef<Attesa | null>(null)
  const attesaRef = useRef<Attesa | null>(null)
  const invioPartito = useRef(false)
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
  // Dal clic sulla notifica di un'automazione.
  apriRef.current = (id) => {
    setMenu(false)
    void mutate(() => window.lume.setActive(id), true)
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
    <LinguaContext.Provider value={linguaDa(impostazioni.lingua, navigator.language)}>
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
    </LinguaContext.Provider>
  )
}
