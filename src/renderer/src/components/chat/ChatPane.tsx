import { useEffect, useRef, useState, type ReactNode } from 'react'
import { attachmentsOf } from '../../../../shared/attachments'
import type { Conversation, Attachment, OllamaStatus } from '../../../../shared/types'
import { contextOf } from '../../../../shared/context'
import { documentBudget } from '../../../../shared/documentParts'
import { Composer } from '../composer/Composer'
import { LuceNuovaChat } from './LuceNuovaChat'
import { PrimaDiCambiare, type FotoChat } from './PrimaDiCambiare'
import { ChatNotices } from './ChatNotices'
import { ChatToolbar } from './ChatToolbar'
import { useFileDrop } from './useFileDrop'
import { stopReading } from '../../readAloud'
import { Destination } from './Destination'
import { SuggerimentoHome } from './SuggerimentoHome'
import { Empty } from './Empty'
import { messaggiConAzioni, testoChat } from './messages'
import { condividiTesto } from './share'
import { Message } from './Message'
import { ActivityLine } from './ActivityLine'

/**
 * The chat screen: toolbar, messages or the empty chat, notices, composer and where the data goes.
 * It keeps scrolling, find in chat, the selected quote and dropped files.
 *
 * @param props.conversation the open chat, or null for a new one
 * @param props.status state of the model server, null while unknown
 * @param props.draft text being written; onDraft changes it
 * @param props.image attached photo as a data URL, or null; onImage changes it
 * @param props.documenti attached documents; onDocumenti changes them
 * @param props.cercaIniziale text to look for as soon as the chat opens
 * @param props.quadernoNome name of the project the chat belongs to
 * @param props.busy true while the model is working
 * @param props.activity what it is doing, or empty
 * @param props.streamingMessageId id of the answer being written, or null
 * @param props.onSend sends the given text, or the draft
 * @param props.onSeguito sends a suggested follow-up
 * @param props.onCitazione sends a question about a selected passage
 * @param props.onMemoria keeps or discards the proposed notes
 * @param props.onNew starts a new chat
 * @param props.onStop stops the answer
 * @param props.onMode changes the mode of the chat
 * @param props.onModel changes its model
 * @param props.onWebSearch turns web search on or off
 * @param props.think whether the model reasons before answering; onThink changes it
 * @param props.onOpenMenu opens the list of chats (phone)
 * @param props.onEditLast edits the last user message
 * @param props.onRetryLast redoes the last answer
 * @param props.onCompatta shortens the context
 * @param props.compattaErrore why that failed, or empty
 * @param props.avviso warning about the answer in progress
 * @param props.suggerimento what to do now, during a first try
 * @param props.onSistema opens the setup checklist
 * @param props.numCtx context size set for the model
 * @param props.esterno outside service that receives the questions, or null
 * @param props.scadenza notice about chats close to deletion
 * @returns the whole chat column
 */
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
  documenti: Attachment[]
  onDocumenti: (documenti: Attachment[]) => void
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
  /** What to do now, during one of the first tries. */
  suggerimento?: string
  /** Only on the computer: opens the setup checklist. */
  onSistema?: () => void
  numCtx: number
  /** Where the questions go if they leave the computer: depends on the server and the chat's model. */
  esterno: string | null
  /** The notice about the chats that are about to be deleted. */
  scadenza?: ReactNode
}) {
  const scroller = useRef<HTMLDivElement>(null)
  // Whether the view follows the bottom as the answer grows.
  const stick = useRef(true)
  const [trovaAperta, setTrovaAperta] = useState(false)
  const [trova, setTrova] = useState('')
  const [cursore, setCursore] = useState(0)
  const [citazione, setCitazione] = useState('')
  const [chatCondivisa, setChatCondivisa] = useState('')
  const { sopra, erroreFile, entraFile, muoviFile, esciFile, lasciaFile } = useFileDrop({ documenti, onImage, onDocumenti })
  const chatId = conversation?.id || ''
  const query = trova.trim().toLocaleLowerCase('it')
  // Messages that match: their text, the names of their documents and their older versions.
  const indici = !query
    ? []
    : (conversation?.messages ?? []).flatMap((message, index) => {
        const nomi = attachmentsOf(message).map((doc) => doc.nome).join('\n')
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
    ? contextOf(conversation, numCtx, status?.gestisceMemoria === false)
    : null
  const percento = contesto?.quota == null ? null : Math.round(contesto.quota * 100)

  // Another chat starts clean; leaving it also stops the reading aloud.
  useEffect(() => {
    setTrova(cercaIniziale || '')
    setTrovaAperta(Boolean(cercaIniziale))
    setCursore(0)
    setCitazione('')
    setChatCondivisa('')
    return () => stopReading()
  }, [chatId, cercaIniziale])

  useEffect(() => {
    if (!chatCondivisa) return
    const timer = window.setTimeout(() => setChatCondivisa(''), 1500)
    return () => window.clearTimeout(timer)
  }, [chatCondivisa])

  // A new answer silences the reading of the old one.
  useEffect(() => {
    if (busy) stopReading()
  }, [busy])

  // ⌘F on the Mac, Ctrl+F elsewhere: find in this chat. On the Mac Ctrl+F stays with the cursor.
  useEffect(() => {
    if (vuota) return
    const mac = /Mac|iPhone|iPad/.test(navigator.platform)
    /**
     * Opens the find field on the shortcut, unless a sheet is open.
     *
     * @param event the key pressed
     */
    const tasto = (event: KeyboardEvent) => {
      const comando = mac ? event.metaKey : event.ctrlKey
      if (!comando || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'f') return
      if (document.querySelector('.sheet-panel')) return
      event.preventDefault()
      setTrovaAperta(true)
      requestAnimationFrame(() => {
        // There are two bars, for computer and phone: take the visible one.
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

  // A single chase of the bottom, which carries on from one update to the next.
  const inseguo = useRef(0)
  const scorrimentoPrima = useRef(0)

  /** Glides towards the bottom, a fifth of what is left at each frame. Does nothing if already gliding. */
  function insegui() {
    if (inseguo.current) return
    /** One step of the glide; it ends at the bottom or when the reader scrolls away. */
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
    // While the answer arrives the view glides to the bottom, without jumps. Opening a chat goes at once.
    if (streamingMessageId && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) insegui()
    else el.scrollTop = el.scrollHeight
  }, [conversation?.messages, activity, streamingMessageId, query])

  useEffect(() => {
    if (corrente < 0) return
    const id = conversation?.messages[corrente]?.id
    if (!id) return
    document.getElementById(`msg-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [corrente, conversation?.messages, query])

  // A selection inside the text of an answer becomes a quote to ask about.
  useEffect(() => {
    /** Reads the current selection: too short, too long or outside an answer clears the quote. */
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

  /** Sends a request to explain the selected passage. */
  function chiediCitazione() {
    if (!citazione || busy) return
    const testo = `Spiegami questo passaggio, restando su quello che dice:\n\n> ${citazione}`
    window.getSelection()?.removeAllRanges()
    setCitazione('')
    onCitazione(testo)
  }

  /** Sends a request to translate the selected passage, to or from Italian. */
  function traduciCitazione() {
    if (!citazione || busy) return
    const testo = `Traduci questo passaggio. Se è in italiano, traducilo in inglese. Se è in un'altra lingua, traducilo in italiano. Resta fedele al testo:\n\n> ${citazione}`
    window.getSelection()?.removeAllRanges()
    setCitazione('')
    onCitazione(testo)
  }

  /** Shares the whole chat as text, or copies it where sharing is not available. */
  function condividiChat() {
    if (!conversation || conversation.messages.length === 0 || busy) return
    void condividiTesto(testoChat(conversation)).then((esito) => {
      if (esito === 'copiato') setChatCondivisa('Copiato')
    })
  }

  /**
   * Moves among the matches, wrapping around at both ends.
   *
   * @param verso -1 for the previous one, 1 for the next
   */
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
          // ! Only scrolling back up detaches from the bottom: a tall block that has just appeared does not count.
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
              {/* During an answer the status line sits inside it: here it stays for the summary. */}
              {busy && activity && !streamingMessageId && <ActivityLine text={activity} />}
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
            documents={documenti}
            onDocuments={onDocumenti}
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
            space={documentBudget(numCtx, status?.gestisceMemoria === false)}
          />
          <Destination external={esterno} percent={percento} web={webSearch} />
        </div>
      </div>
    </section>
  )
}
