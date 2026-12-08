import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Globe, Laptop, Menu, Search, Share, SquarePen, X } from 'lucide-react'
import { documentiDi, MAX_DOCUMENTI } from '../../../../shared/allegati'
import { avvisoSpento } from '../../../../shared/avviso'
import type { Conversation, Documento, OllamaStatus, ToolTrace, UiMessage } from '../../../../shared/types'
import { contestoDi } from '../../../../shared/contesto'
import { installato } from '../../../../shared/modelli'
import { spazioDocumenti } from '../../../../shared/documenti'
import { pagineLette, riassuntoLavoro, sitoDi } from '../../../../shared/siti'
import { TESTI } from '../../../../shared/lingue'
import { preparaDocumento } from '../../documento'
import { preparaFoto } from '../../foto'
import { useLingua } from '../../lingua'
import { Composer } from '../composer/Composer'
import { LuceNuovaChat, PrimaDiCambiare, type FotoChat } from './LuceNuovaChat'
import { Mark } from '../common/Mark'
import { MarkdownView } from './MarkdownView'
import { fermaVoce, inLettura, leggiVoce, suLettura } from '../../voce'

export function ChatPane({
  conversation,
  status,
  draft,
  onDraft,
  image,
  onImage,
  documenti,
  onDocumenti,
  cercaIniziale,
  quadernoNome,
  busy,
  activity,
  streamingMessageId,
  onSend,
  onSeguito,
  onCitazione,
  onMemoria,
  onNew,
  onStop,
  onMode,
  onModel,
  onWebSearch,
  think,
  onThink,
  onOpenMenu,
  onEditLast,
  onRetryLast,
  onCompatta,
  compattaErrore,
  avviso,
  suggerimento,
  onSistema,
  numCtx,
  esterno,
  scadenza
}: {
  conversation: Conversation | null
  status: OllamaStatus | null
  draft: string
  onDraft: (value: string) => void
  image: string | null
  onImage: (image: string | null) => void
  documenti: Documento[]
  onDocumenti: (documenti: Documento[]) => void
  cercaIniziale?: string
  quadernoNome?: string
  busy: boolean
  activity: string
  streamingMessageId: string | null
  onSend: (text?: string) => void
  onSeguito: (text: string) => void
  onCitazione: (text: string) => void
  onMemoria: (tieni: boolean) => void
  onNew: () => void
  onStop: () => void
  onMode: (mode: Conversation['mode']) => void
  onModel: (model: string) => void
  onWebSearch: (value: boolean) => void
  think: boolean
  onThink: (value: boolean) => void
  onOpenMenu: () => void
  onEditLast: () => void
  onRetryLast: () => void
  onCompatta: () => void
  compattaErrore: string
  avviso?: string
  /** Cosa fare adesso, durante una delle prime prove. */
  suggerimento?: string
  /** Solo sul computer: apre la lista di controllo. */
  onSistema?: () => void
  numCtx: number
  /** Dove vanno le domande, se non restano sul computer: dipende dal server e dal modello della chat. */
  esterno: string | null
  /** L'avviso delle chat che stanno per essere cancellate. */
  scadenza?: ReactNode
}) {
  const { allegati } = useLingua().testi
  const scroller = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const [trovaAperta, setTrovaAperta] = useState(false)
  const [trova, setTrova] = useState('')
  const [cursore, setCursore] = useState(0)
  const [citazione, setCitazione] = useState('')
  const [chatCondivisa, setChatCondivisa] = useState('')
  const [sopra, setSopra] = useState(false)
  const [erroreFile, setErroreFile] = useState('')
  const profondita = useRef(0)
  const chatId = conversation?.id || ''
  const query = trova.trim().toLocaleLowerCase('it')
  const indici = !query
    ? []
    : (conversation?.messages ?? []).flatMap((message, index) => {
        const nomi = documentiDi(message).map((doc) => doc.nome).join('\n')
        const vecchie = (message.versioni || []).map((versione) => versione.content).join('\n')
        const testo = `${message.content}\n${nomi}\n${vecchie}`.toLocaleLowerCase('it')
        return testo.includes(query) ? [index] : []
      })
  const corrente = indici.length ? indici[Math.min(cursore, indici.length - 1)] : -1
  const mode = conversation?.mode ?? 'chat'
  const model = conversation?.model ?? ''
  const webSearch = conversation?.webSearch ?? false
  const online = status?.online !== false
  const vuota = !conversation || conversation.messages.length === 0
  const area = useRef<HTMLDivElement>(null)
  const foto = useRef<FotoChat>({ chat: '', messaggi: [], quando: 0 })
  const contesto = conversation?.messages.length
    ? contestoDi(conversation, numCtx, status?.gestisceMemoria === false)
    : null
  const percento = contesto?.quota == null ? null : Math.round(contesto.quota * 100)

  useEffect(() => {
    setTrova(cercaIniziale || '')
    setTrovaAperta(Boolean(cercaIniziale))
    setCursore(0)
    setCitazione('')
    setChatCondivisa('')
    return () => fermaVoce()
  }, [chatId, cercaIniziale])

  useEffect(() => {
    if (!chatCondivisa) return
    const timer = window.setTimeout(() => setChatCondivisa(''), 1500)
    return () => window.clearTimeout(timer)
  }, [chatCondivisa])

  useEffect(() => {
    if (busy) fermaVoce()
  }, [busy])

  // ⌘F sul Mac, Ctrl+F altrove: cerca in questa chat. Sul Mac Ctrl+F resta al cursore.
  useEffect(() => {
    if (vuota) return
    const mac = /Mac|iPhone|iPad/.test(navigator.platform)
    const tasto = (event: KeyboardEvent) => {
      const comando = mac ? event.metaKey : event.ctrlKey
      if (!comando || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'f') return
      if (document.querySelector('.sheet-panel')) return
      event.preventDefault()
      setTrovaAperta(true)
      requestAnimationFrame(() => {
        // Le barre sono due, per computer e telefono: si prende quella che si vede.
        const campo = [...document.querySelectorAll<HTMLInputElement>('[data-trova]')].find((el) => el.offsetParent)
        campo?.focus()
        campo?.select()
      })
    }
    window.addEventListener('keydown', tasto)
    return () => window.removeEventListener('keydown', tasto)
  }, [vuota])

  useEffect(() => {
    setCursore(0)
  }, [query])

  // Un solo inseguimento, che va avanti da un aggiornamento all'altro.
  const inseguo = useRef(0)
  const scorrimentoPrima = useRef(0)

  function insegui() {
    if (inseguo.current) return
    const passo = () => {
      const el = scroller.current
      const manca = el ? el.scrollHeight - el.clientHeight - el.scrollTop : 0
      if (!el || !stick.current || manca < 1) {
        inseguo.current = 0
        return
      }
      el.scrollTop += Math.max(1, manca * 0.2)
      inseguo.current = requestAnimationFrame(passo)
    }
    inseguo.current = requestAnimationFrame(passo)
  }

  useEffect(() => () => cancelAnimationFrame(inseguo.current), [])

  useEffect(() => {
    const el = scroller.current
    if (!el || !stick.current || query) return
    // Mentre arriva la risposta si scivola verso il fondo, non a scatti. Aprendo una chat si va subito.
    if (streamingMessageId && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) insegui()
    else el.scrollTop = el.scrollHeight
  }, [conversation?.messages, activity, streamingMessageId, query])

  useEffect(() => {
    if (corrente < 0) return
    const id = conversation?.messages[corrente]?.id
    if (!id) return
    document.getElementById(`msg-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [corrente, conversation?.messages, query])

  useEffect(() => {
    const aggiorna = () => {
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setCitazione('')
        return
      }
      const text = sel.toString().replace(/\s+/g, ' ').trim()
      if (text.length < 2 || text.length > 700) {
        setCitazione('')
        return
      }
      const node = sel.getRangeAt(0).commonAncestorContainer
      const el = node instanceof Element ? node : node.parentElement
      if (!el?.closest('[data-risposta] .markdown')) {
        setCitazione('')
        return
      }
      setCitazione(text)
    }
    document.addEventListener('selectionchange', aggiorna)
    return () => document.removeEventListener('selectionchange', aggiorna)
  }, [])

  function chiediCitazione() {
    if (!citazione || busy) return
    const testo = `Spiegami questo passaggio, restando su quello che dice:\n\n> ${citazione}`
    window.getSelection()?.removeAllRanges()
    setCitazione('')
    onCitazione(testo)
  }

  function traduciCitazione() {
    if (!citazione || busy) return
    const testo = `Traduci questo passaggio. Se è in italiano, traducilo in inglese. Se è in un'altra lingua, traducilo in italiano. Resta fedele al testo:\n\n> ${citazione}`
    window.getSelection()?.removeAllRanges()
    setCitazione('')
    onCitazione(testo)
  }

  function haFile(event: DragEvent) {
    return [...event.dataTransfer.types].includes('Files')
  }

  function entraFile(event: DragEvent) {
    if (!haFile(event)) return
    event.preventDefault()
    profondita.current += 1
    setSopra(true)
  }

  function muoviFile(event: DragEvent) {
    if (!haFile(event)) return
    event.preventDefault()
  }

  function esciFile() {
    profondita.current = Math.max(0, profondita.current - 1)
    if (profondita.current === 0) setSopra(false)
  }

  async function lasciaFile(event: DragEvent) {
    event.preventDefault()
    profondita.current = 0
    setSopra(false)
    const files = [...event.dataTransfer.files]
    let fotoMessa = false
    let docs = [...documenti]
    let aggiunti = 0
    let errore = ''
    for (const file of files) {
      const foto = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name)
      if (foto) {
        if (fotoMessa) continue
        try {
          onImage(await preparaFoto(file, allegati))
          fotoMessa = true
        } catch (error) {
          errore = error instanceof Error ? error.message : allegati.fotoIlleggibile
        }
        continue
      }
      if (docs.length >= MAX_DOCUMENTI) {
        errore = allegati.soloDue
        continue
      }
      try {
        docs = [...docs, await preparaDocumento(file, allegati)]
        aggiunti += 1
      } catch (error) {
        errore = error instanceof Error ? error.message : allegati.documentoIlleggibile
      }
    }
    if (aggiunti) onDocumenti(docs)
    setErroreFile(errore)
  }

  function condividiChat() {
    if (!conversation || conversation.messages.length === 0 || busy) return
    void condividiTesto(testoChat(conversation)).then((esito) => {
      if (esito === 'copiato') setChatCondivisa('Copiato')
    })
  }

  function vaiTrova(verso: number) {
    if (!indici.length) return
    setCursore((indice) => (indice + verso + indici.length) % indici.length)
  }

  return (
    <section
      className="gesture-y relative flex min-w-0 flex-1 flex-col bg-[#0a0a0a]"
      onDragEnter={entraFile}
      onDragOver={muoviFile}
      onDragLeave={esciFile}
      onDrop={(event) => void lasciaFile(event)}
    >
      {sopra && (
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-black/55">
          <p className="rounded-2xl border border-white/20 bg-[#141414] px-4 py-3 text-sm text-white">Lascia la foto o il documento</p>
        </div>
      )}
      <div className="app-drag hidden h-[52px] shrink-0 items-center justify-end gap-1 pr-3 md:flex">
        <button
          type="button"
          onClick={condividiChat}
          disabled={!conversation?.messages.length || busy}
          aria-label="Condividi la chat"
          className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <Share size={18} />
        </button>
        <button
          type="button"
          onClick={() => setTrovaAperta((aperta) => !aperta)}
          aria-label="Cerca in questa chat"
          aria-pressed={trovaAperta}
          className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
        >
          <Search size={18} />
        </button>
        <button
          type="button"
          onClick={onNew}
          aria-label="Nuova chat"
          className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
        >
          <SquarePen size={18} />
        </button>
      </div>
      {trovaAperta && (
        <div className="hidden border-b border-white/[0.06] px-4 py-2 md:block">
          <BarraTrova
            value={trova}
            onChange={setTrova}
            indice={indici.length ? Math.min(cursore, indici.length - 1) + 1 : 0}
            totale={indici.length}
            onPrev={() => vaiTrova(-1)}
            onNext={() => vaiTrova(1)}
            onClose={() => {
              setTrovaAperta(false)
              setTrova('')
            }}
          />
        </div>
      )}
      <header className="sticky top-0 shrink-0 border-b border-white/[0.06] bg-[#0c0c0c] pt-[env(safe-area-inset-top)] md:hidden">
        {trovaAperta ? (
          <div className="flex h-14 items-center gap-1 px-2">
            <BarraTrova
              value={trova}
              onChange={setTrova}
              indice={indici.length ? Math.min(cursore, indici.length - 1) + 1 : 0}
              totale={indici.length}
              onPrev={() => vaiTrova(-1)}
              onNext={() => vaiTrova(1)}
              onClose={() => {
                setTrovaAperta(false)
                setTrova('')
              }}
            />
          </div>
        ) : (
          <div className="flex h-14 items-center px-1">
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Conversazioni"
              className="press grid h-11 w-11 place-items-center rounded-full text-white"
            >
              <Menu size={22} />
            </button>
            <h1 className="min-w-0 flex-1 truncate text-center text-[15px] font-medium">{conversation?.title || 'Fioca'}</h1>
            <button
              type="button"
              onClick={condividiChat}
              disabled={!conversation?.messages.length || busy}
              aria-label="Condividi la chat"
              className="press grid h-11 w-11 place-items-center rounded-full text-white disabled:opacity-30"
            >
              <Share size={20} />
            </button>
            <button
              type="button"
              onClick={() => setTrovaAperta(true)}
              aria-label="Cerca in questa chat"
              className="press grid h-11 w-11 place-items-center rounded-full text-white"
            >
              <Search size={20} />
            </button>
            <button
              type="button"
              onClick={onNew}
              aria-label="Nuova chat"
              className="press grid h-11 w-11 place-items-center rounded-full text-white"
            >
              <SquarePen size={20} />
            </button>
          </div>
        )}
      </header>
      <SuggerimentoHome />
      {scadenza}
      <PrimaDiCambiare chat={chatId} area={area} foto={foto} />
      <div ref={area} className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        className="phone-scroll flex-1 overflow-y-auto"
        onScroll={(event) => {
          const el = event.currentTarget
          const manca = el.scrollHeight - el.scrollTop - el.clientHeight
          // Si stacca solo chi torna su: un blocco alto appena comparso non conta.
          if (manca < 2) stick.current = true
          else if (el.scrollTop < scorrimentoPrima.current - 1) stick.current = false
          else if (manca < 80) stick.current = true
          scorrimentoPrima.current = el.scrollTop
        }}
      >
        <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col px-4 pb-6 md:pb-8">
          {!conversation || vuota ? (
            <Empty
              key={chatId}
              esterno={esterno}
              quadernoNome={quadernoNome}
              onPick={(text) => {
                onDraft(text)
                onSend(text)
              }}
            />
          ) : (
            <div className="space-y-7 pt-5 md:space-y-9 md:pt-3">
              {conversation.contestoCompatto && (
                <p className="text-xs leading-5 text-white/50">
                  Il modello tiene il riassunto. I messaggi restano in questa chat.
                </p>
              )}
              {messaggiConAzioni(conversation.messages, busy).map((item, index) => (
                <div key={item.message.id} id={`msg-${item.message.id}`} className={index === corrente ? 'rounded-2xl ring-1 ring-[#f4efe6]/40' : undefined}>
                <Message
                  message={item.message}
                  streaming={item.message.id === streamingMessageId}
                  activity={item.message.id === streamingMessageId ? activity : ''}
                  canEdit={item.canEdit}
                  canRetry={item.canRetry}
                  query={query}
                  onEdit={onEditLast}
                  onRetry={onRetryLast}
                  onSeguito={onSeguito}
                  onMemoria={onMemoria}
                />
                </div>
              ))}
              {/* Durante una risposta la riga sta dentro la risposta: qui resta per il riassunto. */}
              {busy && activity && !streamingMessageId && <Attivita testo={activity} />}
            </div>
          )}
        </div>
      </div>
      {vuota && <LuceNuovaChat chat={chatId} foto={foto} scritto={draft.length} />}
      </div>
      <div className="phone-dock px-0 md:static md:bg-transparent md:px-4 md:pb-4">
        <div className="mx-auto w-full max-w-[760px]">
          {status && !status.online && (
            <p className="mb-2 px-3 text-sm text-red-200/90">
              {avvisoSpento(status)}
              {onSistema && <Sistema onClick={onSistema} />}
            </p>
          )}
          {status?.online && model && (status.gestisceMemoria !== false || status.models.length > 0) && !installato(status.models, model) && (
            <p className="mb-2 px-3 text-sm text-amber-100/90">
              {status.gestisceMemoria === false
                ? `Il modello «${model}» non risulta su questo server.`
                : onSistema
                  ? `Il modello «${model}» non è installato.`
                  : `Il modello «${model}» non è installato sul computer.`}
              {onSistema && <Sistema onClick={onSistema} />}
            </p>
          )}
          {contesto?.quasiPieno && !busy && (conversation?.messages.length ?? 0) >= 2 && (
            <div className="mb-2 flex flex-wrap items-center gap-2 px-3">
              <p className="min-w-0 flex-1 text-xs leading-5 text-amber-100/90">
                {percento == null
                  ? 'Questa chat è molto lunga.'
                  : `Contesto pieno al ${percento}%. Oltre il limite il modello perde i messaggi più vecchi.`}
              </p>
              <button
                type="button"
                onClick={onCompatta}
                className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80"
              >
                Compatta
              </button>
            </div>
          )}
          {compattaErrore && <p className="mb-2 px-3 text-xs text-red-300">{compattaErrore}</p>}
          {chatCondivisa === 'Copiato' && <p className="mb-2 px-3 text-xs text-white/55">Chat copiata.</p>}
          {erroreFile && <p className="mb-2 px-3 text-xs text-red-300">{erroreFile}</p>}
          {avviso && busy && <p className="mb-2 px-3 text-xs text-amber-100/90">{avviso}</p>}
          {suggerimento && !busy && <p className="mb-2 px-3 text-xs text-white/60" role="status">{suggerimento}</p>}
          {citazione && (
            <div className="mb-2 flex flex-wrap items-center gap-2 px-3">
              <p className="min-w-0 flex-1 truncate text-xs text-white/55">«{citazione}»</p>
              <button
                type="button"
                disabled={busy}
                onClick={traduciCitazione}
                className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80 disabled:opacity-40"
              >
                Traduci
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={chiediCitazione}
                className="tono shrink-0 rounded-full px-3 py-1.5 text-xs font-medium disabled:opacity-40"
              >
                Chiedi su questo
              </button>
            </div>
          )}
          <Composer
            value={draft}
            onChange={onDraft}
            image={image}
            onImage={onImage}
            documenti={documenti}
            onDocumenti={onDocumenti}
            onSubmit={() => onSend()}
            onStop={onStop}
            busy={busy}
            mode={mode}
            onMode={onMode}
            model={model}
            models={status?.models ?? (model ? [model] : [])}
            onModel={onModel}
            webSearch={webSearch}
            onWebSearch={onWebSearch}
            think={think}
            onThink={onThink}
            disabled={!online}
            spazio={spazioDocumenti(numCtx, status?.gestisceMemoria === false)}
          />
          <DoveVa esterno={esterno} percento={percento} web={webSearch} />
        </div>
      </div>
    </section>
  )
}

/** Sotto il riquadro si vede sempre, anche sul telefono, se la chat resta in casa o va online. */
function DoveVa({ esterno, percento, web }: { esterno: string | null; percento: number | null; web: boolean }) {
  const { lingua, testi: tutti } = useLingua()
  const testi = tutti.casella
  // Dal telefono «questo computer» sembrerebbe il telefono.
  const resta = window.lume.kind === 'remote' ? testi.restaACasa : testi.restaQui
  const Icona = esterno ? Globe : Laptop
  return (
    <p lang={lingua} className="flex items-center justify-center gap-1.5 px-3 py-1 text-center text-[11px] leading-4 text-white/50 sm:pb-0 sm:pt-2">
      <Icona size={12} className={`shrink-0 ${esterno ? 'text-[#e7a33a]' : ''}`} aria-hidden="true" />
      <span className="min-w-0">
        <span className={esterno ? 'text-[#e7a33a]' : undefined}>{esterno ? testi.vaOnline(esterno) : resta}</span>
        {/* Le ricerche escono anche quando il modello è qui: sul telefono si dice solo a Web acceso. */}
        {web && <span className="sm:hidden"> · {testi.ricercheEscono}</span>}
        <span className="hidden sm:inline">
          {percento == null ? '' : ` · ${testi.contesto(percento)}`} · {testi.comeSiScrive}
        </span>
      </span>
    </p>
  )
}

function SuggerimentoHome() {
  const [mostra, setMostra] = useState(false)

  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    const sola =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    // Nel browser window.lume c'è già: è il ponte verso il computer.
    setMostra(ios && !sola && window.lume?.kind === 'remote')
  }, [])

  if (!mostra) return null
  return (
    <p className="bg-[#141414] px-4 py-2 text-center text-[12px] leading-4 text-white/55 md:hidden">
      I tasti di Safari spariscono se apri Fioca dall’icona sulla Home. Condividi, poi Aggiungi a Home.
    </p>
  )
}

function Empty({
  esterno,
  quadernoNome,
  onPick
}: {
  esterno: string | null
  quadernoNome?: string
  onPick: (text: string) => void
}) {
  const ideas = [
    'Spiegami in due frasi cosa sai fare'
  ]
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-1 pb-10 text-center md:pb-16">
      <div data-fiamma className="h-11 w-11">
        <div className="si-accende">
          <div data-inclina className="origin-[50%_80%]">
            <Mark size={44} accesa />
          </div>
        </div>
      </div>
      {quadernoNome && <p className="sorge mt-4 text-xs text-white/50">{quadernoNome}</p>}
      <h1 className="sorge mt-5 text-[1.7rem] font-semibold tracking-tight [--n:1] sm:text-4xl">Cosa vuoi sapere?</h1>
      <p className="sorge mt-3 max-w-md text-sm text-white/45 [--n:2]">
        {esterno ? `Le domande vanno a ${esterno}.` : 'Il modello gira sul tuo computer.'} Attiva la ricerca web quando ti
        servono fonti aggiornate.
      </p>
      <div className="mt-6 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
        {ideas.map((idea, indice) => (
          <button
            key={idea}
            type="button"
            onClick={() => onPick(idea)}
            style={{ animationDelay: `calc(var(--accensione, 200ms) + ${90 + 80 * (indice + 3)}ms)` }}
            className="sorge rounded-2xl border border-white/10 px-4 py-3 text-left text-[15px] text-white/75 hover:bg-white/10 sm:rounded-full sm:px-3 sm:py-1.5 sm:text-center sm:text-sm"
          >
            {idea}
          </button>
        ))}
      </div>
    </div>
  )
}

function messaggiConAzioni(messages: UiMessage[], busy: boolean) {
  let ultimoUtente = -1
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'user') {
      ultimoUtente = i
      break
    }
  }
  return messages.map((message, index) => ({
    message,
    canEdit: !busy && message.role === 'user' && index === ultimoUtente,
    canRetry: !busy && message.role === 'assistant' && index === messages.length - 1
  }))
}

function Message({
  message,
  streaming,
  activity,
  canEdit,
  canRetry,
  query,
  onEdit,
  onRetry,
  onSeguito,
  onMemoria
}: {
  message: UiMessage
  streaming: boolean
  activity: string
  canEdit: boolean
  canRetry: boolean
  query: string
  onEdit: () => void
  onRetry: () => void
  onSeguito: (text: string) => void
  onMemoria: (tieni: boolean) => void
}) {
  const precedenti = message.versioni?.length || 0
  const [vista, setVista] = useState(precedenti)
  const [copied, setCopied] = useState(false)
  const [condiviso, setCondiviso] = useState('')
  const [letta, setLetta] = useState(() => inLettura(message.id))
  useEffect(() => suLettura(() => setLetta(inLettura(message.id))), [message.id])
  useEffect(() => {
    setVista(message.versioni?.length || 0)
  }, [message.id, message.versioni?.length])
  useEffect(() => {
    if (!query) return
    const trovata = indiceVersione(message, query)
    if (trovata != null) setVista(trovata)
  }, [message.id, message.content, message.versioni, query])
  const mostrato = vistaMessaggio(message, vista)
  const ultima = vista >= precedenti
  useEffect(() => {
    if (!copied && !condiviso) return
    const timer = window.setTimeout(() => {
      setCopied(false)
      setCondiviso('')
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [copied, condiviso])
  if (message.role === 'user') {
    return (
      <div className="msg-in flex flex-col items-end gap-1">
        <div data-bolla className="selezionabile max-w-[88%] whitespace-pre-wrap rounded-[22px] bg-[#1c1c1c] px-4 py-3 text-[16px] leading-7 md:text-[15px]">
          {message.image && (
            <img
              src={message.image}
              alt=""
              className={`max-h-64 rounded-xl object-cover ${message.content || documentiDi(message).length ? 'mb-2' : ''}`}
            />
          )}
          {documentiDi(message).map((doc, index) => (
            <details key={`${doc.nome}-${index}`} className="mb-2">
              <summary className="cursor-pointer text-sm text-white/70">
                {doc.nome}
                {doc.tagliato ? ' · testo accorciato' : ''}
              </summary>
              <p className="selezionabile mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap text-xs leading-5 text-white/60">{doc.testo}</p>
            </details>
          ))}
          {message.content}
        </div>
        {canEdit && (
          <button type="button" onClick={onEdit} className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white">
            Modifica
          </button>
        )}
      </div>
    )
  }

  return (
    <article data-risposta className="msg-in text-[16px] leading-8 md:text-[15.5px]">
      <Lavoro
        passi={mostrato.traces || []}
        inCorso={streaming && ultima}
        scritto={Boolean(mostrato.content)}
        activity={activity}
        messaggio={message.id}
        pensiero={mostrato.thinking || ''}
        ragionato={mostrato.ragionato}
      />
      {mostrato.content && <MarkdownView text={mostrato.content} streaming={streaming && ultima} />}
      {/* Le fonti arrivano a risposta finita: prima si sposterebbero a ogni riga. */}
      {!(streaming && ultima) && <Fonti message={mostrato} />}
      {mostrato.error && <p className="mt-2 text-sm text-red-300">{mostrato.error}</p>}
      {canRetry && !streaming && precedenti > 0 && (
        <div className="mt-3 flex items-center gap-1" aria-label="Versioni della risposta">
          <button
            type="button"
            aria-label="Risposta precedente"
            disabled={vista === 0}
            onClick={() => setVista((corrente) => Math.max(0, corrente - 1))}
            className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs text-white/45">
            {vista + 1} di {precedenti + 1}
          </span>
          <button
            type="button"
            aria-label="Risposta successiva"
            disabled={vista >= precedenti}
            onClick={() => setVista((corrente) => Math.min(precedenti, corrente + 1))}
            className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
      {canRetry && ultima && !!message.seguiti?.length && (
        <div className="mt-4 flex flex-col items-start gap-2.5">
          {message.seguiti.map((testo) => (
            <button
              key={testo}
              type="button"
              onClick={() => onSeguito(testo)}
              className="max-w-full rounded-2xl border border-white/10 px-3 py-2 text-left text-sm text-white/75 hover:bg-white/10"
            >
              {testo}
            </button>
          ))}
        </div>
      )}
      {canRetry && ultima && message.memoria?.stato === 'proposta' && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
          <p className="text-xs text-white/45">Tenere in nota?</p>
          <ul className="mt-1 space-y-1 text-sm text-white/80">
            {message.memoria.righe.map((riga) => (
              <li key={riga}>{riga}</li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => onMemoria(true)} className="tono rounded-full px-3 py-1 text-xs font-medium">
              Tieni
            </button>
            <button type="button" onClick={() => onMemoria(false)} className="rounded-full px-3 py-1 text-xs text-white/60 hover:bg-white/10">
              No
            </button>
          </div>
        </div>
      )}
      {!streaming && mostrato.content && (
        <div className="mt-2 flex flex-wrap gap-1">
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              if (!copiaTesto(mostrato.content)) return
              setCopied(true)
            }}
          >
            {copied ? 'Copiato' : 'Copia'}
          </button>
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              void condividiTesto(mostrato.content).then((esito) => {
                if (esito === 'copiato') setCondiviso('Copiato')
              })
            }}
          >
            {condiviso || 'Condividi'}
          </button>
          {canRetry && ultima && (
            <button
              type="button"
              aria-pressed={letta}
              className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
              onClick={() => leggiVoce(message.id, mostrato.content)}
            >
              {letta ? 'Stop' : 'Leggi'}
            </button>
          )}
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              const name = mostrato.content.split('\n').find((line) => line.trim()) || 'risposta'
              void window.lume.exportMarkdown(name.replace(/^#+\s*/, ''), mostrato.content)
            }}
          >
            Esporta .md
          </button>
          {canRetry && (
            <button type="button" onClick={onRetry} className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white">
              Rifai
            </button>
          )}
        </div>
      )}
      {!streaming && !message.content && canRetry && (
        <button type="button" onClick={onRetry} className="mt-2 rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white">
          Rifai
        </button>
      )}
    </article>
  )
}

const URL_RE = /https?:\/\/[^\s<>)\]]+/g

function indiceVersione(message: UiMessage, query: string): number | null {
  if (!query) return null
  const precedenti = message.versioni || []
  if (message.content.toLocaleLowerCase('it').includes(query)) return precedenti.length
  const indice = precedenti.findIndex((versione) => versione.content.toLocaleLowerCase('it').includes(query))
  return indice >= 0 ? indice : null
}

function vistaMessaggio(message: UiMessage, vista: number): UiMessage {
  const precedenti = message.versioni || []
  if (vista >= precedenti.length) return message
  const scelta = precedenti[vista]
  if (!scelta) return message
  return {
    ...message,
    content: scelta.content,
    thinking: scelta.thinking,
    traces: scelta.traces,
    ragionato: scelta.ragionato,
    error: scelta.error,
    seguiti: undefined,
    memoria: undefined
  }
}

function testoChat(conversation: Conversation): string {
  const righe = [`# ${conversation.title}`, '']
  for (const message of conversation.messages) {
    const chi = message.role === 'user' ? 'Tu' : 'Fioca'
    const extra = [
      message.image ? 'Foto allegata.' : '',
      ...documentiDi(message).map((doc) => `Documento: ${doc.nome}`)
    ].filter(Boolean)
    const corpo = [message.content.trim(), ...extra].filter(Boolean).join('\n\n')
    if (!corpo) continue
    righe.push(`**${chi}**`, '', corpo, '')
  }
  return righe.join('\n').trim()
}

function fontiMessaggio(message: UiMessage): { title: string; url: string }[] {
  const seen = new Set<string>()
  const out: { title: string; url: string }[] = []
  const add = (url: string, title?: string) => {
    const clean = url.replace(/[.,;]+$/, '')
    if (!clean.startsWith('http') || seen.has(clean)) return
    seen.add(clean)
    out.push({ url: clean, title: title?.trim() || sitoDi(clean) })
  }
  for (const trace of message.traces || []) {
    const listed = trace.sources || []
    for (const source of listed) add(source.url, source.title)
    if (listed.length === 0) {
      for (const match of trace.detail.match(URL_RE) || []) add(match)
    }
  }
  return out
}

function Fonti({ message }: { message: UiMessage }) {
  const fonti = fontiMessaggio(message)
  if (fonti.length === 0) return null
  return (
    <div className="msg-in mt-3">
      <p className="mb-1.5 text-xs text-white/55">Fonti</p>
      <ul className="flex flex-col gap-1.5">
        {fonti.map((source) => (
          <li key={source.url}>
            <button
              type="button"
              onClick={() => void window.lume.openExternal(source.url)}
              className="max-w-full truncate text-left text-sm text-white/75 underline decoration-white/20 underline-offset-2 hover:text-white"
            >
              {source.title}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

async function condividiTesto(text: string): Promise<'ok' | 'annullato' | 'copiato'> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'Fioca', text })
      return 'ok'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'annullato'
    }
  }
  return copiaTesto(text) ? 'copiato' : 'annullato'
}

function copiaTesto(text: string): boolean {
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(text).catch(() => undefined)
    return true
  }
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '0'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.focus()
  area.select()
  area.setSelectionRange(0, area.value.length)
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()
  return ok
}

function BarraTrova({
  value,
  onChange,
  indice,
  totale,
  onPrev,
  onNext,
  onClose
}: {
  value: string
  onChange: (value: string) => void
  indice: number
  totale: number
  onPrev: () => void
  onNext: () => void
  onClose: () => void
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <input
        autoFocus
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            if (event.shiftKey) onPrev()
            else onNext()
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            onClose()
          }
        }}
        data-trova
        placeholder="Cerca in questa chat"
        aria-label="Cerca in questa chat"
        className="min-w-0 flex-1 bg-transparent px-2 py-1 text-base text-white outline-none placeholder:text-white/40 md:text-sm"
      />
      <span className="shrink-0 text-xs text-white/45">{totale ? `${indice}/${totale}` : '0'}</span>
      <button type="button" aria-label="Precedente" onClick={onPrev} className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10">
        <ChevronUp size={16} />
      </button>
      <button type="button" aria-label="Successivo" onClick={onNext} className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10">
        <ChevronDown size={16} />
      </button>
      <button type="button" aria-label="Chiudi ricerca" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10">
        <X size={16} />
      </button>
    </div>
  )
}

/** La chat è ancora tutta in italiano: questi testi cambiano lingua insieme al resto della schermata. */
const TESTI_LAVORO = TESTI.it.lavoro

/** Fuori dai componenti: cambiando chat e tornando il conto non riparte. */
const partenze = new Map<string, number>()

function Secondi({ messaggio }: { messaggio: string }) {
  const [adesso, setAdesso] = useState(Date.now)
  if (!partenze.has(messaggio)) partenze.set(messaggio, Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setAdesso(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const secondi = Math.floor((adesso - partenze.get(messaggio)!) / 1000)
  if (secondi < 1) return null
  return (
    <span className="shrink-0 text-xs tabular-nums text-white/40" aria-hidden="true">
      {secondi} s
    </span>
  )
}

/** La riga con la candela: cosa sta facendo adesso il modello. `passo` è il ritmo della fiamma. */
function Attivita({ testo, lucida = true, passo, messaggio }: { testo: string; lucida?: boolean; passo?: string; messaggio?: string }) {
  return (
    <div className="flex items-center gap-2.5 text-sm leading-6 text-white/55" style={passo ? ({ '--passo': passo } as CSSProperties) : undefined}>
      <span className="candela-attesa shrink-0">
        <Mark size={26} accesa />
      </span>
      {/* La chiave fa rientrare il testo con una dissolvenza ogni volta che cambia. */}
      <span key={testo} className="entra min-w-0" role="status">
        <span className={lucida ? 'testo-lucido' : undefined}>{testo}</span>
      </span>
      {messaggio && <Secondi messaggio={messaggio} />}
    </div>
  )
}

/** Le ultime due righe di quello che il modello sta pensando. */
function Pensiero({ testo }: { testo: string }) {
  // L'inizio avanza a scatti: se seguisse ogni parola, le righe andrebbero a capo di continuo in punti diversi.
  const da = Math.floor(Math.max(0, testo.length - 600) / 400) * 400
  return (
    <div className="pensiero ml-9 mt-1 text-xs leading-5 text-white/45" aria-hidden="true">
      <p>{testo.slice(da)}</p>
    </div>
  )
}

/**
 * Sopra la risposta: mentre lavora la candela, il ragionamento che scorre e i siti che compaiono;
 * poi una riga sola, che si apre. Senza ragionamento né ricerche si ritira appena arriva il testo.
 */
function Lavoro({
  passi,
  inCorso,
  scritto,
  activity,
  messaggio,
  pensiero,
  ragionato
}: {
  passi: ToolTrace[]
  inCorso: boolean
  scritto: boolean
  activity: string
  messaggio: string
  pensiero: string
  ragionato?: number
}) {
  const [vissuta] = useState(inCorso)
  const pagine = pagineLette(passi)
  const rimane = passi.length > 0 || Boolean(pensiero)
  const aperta = inCorso && (!scritto || rimane)
  // Una chat riletta senza niente da raccontare non occupa nemmeno lo spazio.
  if (!rimane && !inCorso && !vissuta) return null
  // «Scrivo…» arriva dal computer anche prima della prima parola.
  const pensa = !scritto && (!activity || activity === 'Scrivo…')
  const testo = pensa ? TESTI_LAVORO.pensa : activity || 'Scrivo…'
  return (
    <div className={`ritira ${aperta || rimane ? '' : 'ritirata'}`}>
      <div className="min-h-0 overflow-hidden">
        <div className="pb-3">
          {inCorso ? (
            <>
              <Attivita
                testo={testo}
                lucida={!scritto || testo !== 'Scrivo…'}
                passo={scritto ? '1.1s' : pensa ? '2.6s' : '1.7s'}
                messaggio={messaggio}
              />
              {!scritto && pensiero && <Pensiero testo={pensiero} />}
            </>
          ) : (
            rimane && (
              <details className="group entra">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm leading-6 text-white/55 hover:text-white/80">
                  <ChevronRight size={14} className="shrink-0 transition group-open:rotate-90" aria-hidden="true" />
                  {riassuntoLavoro(passi, Boolean(pensiero), ragionato, TESTI_LAVORO)}
                </summary>
                <div className="mt-2 space-y-1.5">
                  {pensiero && (
                    <p className="selezionabile whitespace-pre-wrap rounded-xl bg-white/[0.04] px-3 py-2 text-xs leading-5 text-white/55">
                      {pensiero}
                    </p>
                  )}
                  {passi.map((passo) => (
                    <Trace key={passo.id} trace={passo} />
                  ))}
                </div>
              </details>
            )
          )}
          {pagine.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Pagine lette">
              {pagine.map((pagina) => (
                <li key={pagina.sito} className="spunta">
                  <button
                    type="button"
                    onClick={() => void window.lume.openExternal(pagina.url)}
                    className="rounded-full border border-white/20 px-2.5 text-xs leading-5 text-white/75 hover:bg-white/10 hover:text-white"
                  >
                    {pagina.sito}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

function Trace({ trace }: { trace: ToolTrace }) {
  return (
    <details className="group rounded-xl bg-white/[0.04] px-3 py-2 text-sm text-white/65">
      <summary className="flex cursor-pointer list-none items-center gap-2">
        <svg className="h-3 w-3 shrink-0 transition group-open:rotate-90" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <span className="truncate">{trace.label}</span>
      </summary>
      <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-xs leading-5 text-white/55">{trace.detail}</pre>
    </details>
  )
}

function Sistema({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="ml-2 underline decoration-current underline-offset-2">
      Sistemalo
    </button>
  )
}
