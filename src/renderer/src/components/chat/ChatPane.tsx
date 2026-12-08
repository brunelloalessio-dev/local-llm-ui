import { useEffect, useRef, useState, type ReactNode } from 'react'
import { documentiDi } from '../../../../shared/allegati'
import type { Conversation, Documento, OllamaStatus } from '../../../../shared/types'
import { contestoDi } from '../../../../shared/contesto'
import { spazioDocumenti } from '../../../../shared/documenti'
import { Composer } from '../composer/Composer'
import { LuceNuovaChat } from './LuceNuovaChat'
import { PrimaDiCambiare, type FotoChat } from './PrimaDiCambiare'
import { ChatNotices } from './ChatNotices'
import { ChatToolbar } from './ChatToolbar'
import { useFileDrop } from './useFileDrop'
import { fermaVoce } from '../../voce'
import { DoveVa } from './DoveVa'
import { SuggerimentoHome } from './SuggerimentoHome'
import { Empty } from './Empty'
import { messaggiConAzioni, testoChat } from './messages'
import { condividiTesto } from './share'
import { Message } from './Message'
import { Attivita } from './Attivita'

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
  const scroller = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const [trovaAperta, setTrovaAperta] = useState(false)
  const [trova, setTrova] = useState('')
  const [cursore, setCursore] = useState(0)
  const [citazione, setCitazione] = useState('')
  const [chatCondivisa, setChatCondivisa] = useState('')
  const { sopra, erroreFile, entraFile, muoviFile, esciFile, lasciaFile } = useFileDrop({ documenti, onImage, onDocumenti })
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
      <ChatToolbar
        conversation={conversation}
        busy={busy}
        trova={trova}
        setTrova={setTrova}
        trovaAperta={trovaAperta}
        setTrovaAperta={setTrovaAperta}
        indici={indici}
        cursore={cursore}
        vaiTrova={vaiTrova}
        condividiChat={condividiChat}
        onNew={onNew}
        onOpenMenu={onOpenMenu}
      />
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
          <ChatNotices
            conversation={conversation}
            status={status}
            model={model}
            busy={busy}
            contesto={contesto}
            percento={percento}
            onSistema={onSistema}
            onCompatta={onCompatta}
            compattaErrore={compattaErrore}
            chatCondivisa={chatCondivisa}
            erroreFile={erroreFile}
            avviso={avviso}
            suggerimento={suggerimento}
            citazione={citazione}
            traduciCitazione={traduciCitazione}
            chiediCitazione={chiediCitazione}
          />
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
