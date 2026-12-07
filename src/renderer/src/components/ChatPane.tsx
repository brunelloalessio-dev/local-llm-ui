import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Menu, Search, SquarePen, X } from 'lucide-react'
import type { Conversation, Documento, OllamaStatus, ToolTrace, UiMessage } from '../../../shared/types'
import { Composer } from './Composer'
import { Mark } from './Mark'
import { MarkdownView } from './MarkdownView'
import { fermaVoce, inLettura, leggiVoce, suLettura } from '../voce'

export function ChatPane({
  conversation,
  status,
  draft,
  onDraft,
  image,
  onImage,
  documento,
  onDocumento,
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
  onDigest,
  onCompatta,
  compattaErrore
}: {
  conversation: Conversation | null
  status: OllamaStatus | null
  draft: string
  onDraft: (value: string) => void
  image: string | null
  onImage: (image: string | null) => void
  documento: Documento | null
  onDocumento: (documento: Documento | null) => void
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
  onDigest: () => void
  onCompatta: () => void
  compattaErrore: string
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const [trovaAperta, setTrovaAperta] = useState(false)
  const [trova, setTrova] = useState('')
  const [cursore, setCursore] = useState(0)
  const [citazione, setCitazione] = useState('')
  const chatId = conversation?.id || ''
  const query = trova.trim().toLocaleLowerCase('it')
  const indici = !query
    ? []
    : (conversation?.messages ?? []).flatMap((message, index) => {
        const testo = `${message.content}\n${message.documento?.nome || ''}`.toLocaleLowerCase('it')
        return testo.includes(query) ? [index] : []
      })
  const corrente = indici.length ? indici[Math.min(cursore, indici.length - 1)] : -1
  const mode = conversation?.mode ?? 'chat'
  const model = conversation?.model ?? ''
  const webSearch = conversation?.webSearch ?? false
  const online = status?.online !== false

  useEffect(() => {
    setTrova('')
    setTrovaAperta(false)
    setCursore(0)
    setCitazione('')
    return () => fermaVoce()
  }, [chatId])

  useEffect(() => {
    if (busy) fermaVoce()
  }, [busy])

  useEffect(() => {
    setCursore(0)
  }, [query])

  useEffect(() => {
    const el = scroller.current
    if (!el || !stick.current || query) return
    el.scrollTop = el.scrollHeight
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

  function vaiTrova(verso: number) {
    if (!indici.length) return
    setCursore((indice) => (indice + verso + indici.length) % indici.length)
  }

  return (
    <section className="gesture-y flex min-w-0 flex-1 flex-col bg-[#0a0a0a]">
      <div className="app-drag hidden h-[52px] shrink-0 items-center justify-end gap-1 pr-3 md:flex">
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
      <header className="relative shrink-0 border-b border-white/[0.06] bg-[#0c0c0c] pt-[env(safe-area-inset-top)] md:hidden">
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
            <h1 className="min-w-0 flex-1 truncate text-center text-[15px] font-medium">{conversation?.title || 'Lume'}</h1>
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
      <div
        ref={scroller}
        className="phone-scroll flex-1 overflow-y-auto"
        onScroll={(event) => {
          const el = event.currentTarget
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
        }}
      >
        <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col px-4 pb-6 md:pb-8">
          {!conversation || conversation.messages.length === 0 ? (
            <Empty
              quadernoNome={quadernoNome}
              onPick={(text) => {
                onDraft(text)
                onSend(text)
              }}
              onDigest={onDigest}
            />
          ) : (
            <div className="space-y-7 pt-5 md:space-y-9 md:pt-3">
              {convieneCompattare(conversation) && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="max-w-md text-xs leading-5 text-white/50">
                    {conversation.contestoCompatto
                      ? 'Il modello tiene il riassunto. I messaggi restano in questa chat.'
                      : 'La chat è lunga per il contesto del modello.'}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onCompatta}
                    className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80 disabled:opacity-40"
                  >
                    Compatta
                  </button>
                </div>
              )}
              {compattaErrore && <p className="text-xs text-red-300">{compattaErrore}</p>}
              {messaggiConAzioni(conversation.messages, busy).map((item, index) => (
                <div key={item.message.id} id={`msg-${item.message.id}`} className={index === corrente ? 'rounded-2xl ring-1 ring-[#f4efe6]/40' : undefined}>
                <Message
                  message={item.message}
                  streaming={item.message.id === streamingMessageId}
                  canEdit={item.canEdit}
                  canRetry={item.canRetry}
                  onEdit={onEditLast}
                  onRetry={onRetryLast}
                  onSeguito={onSeguito}
                  onMemoria={onMemoria}
                />
                </div>
              ))}
              {busy && activity && <p className="text-sm text-white/45">{activity}</p>}
            </div>
          )}
        </div>
      </div>
      <div className="phone-dock px-0 md:static md:bg-transparent md:px-4 md:pb-4">
        <div className="mx-auto w-full max-w-[760px]">
          {status && !status.online && (
            <p className="mb-2 px-3 text-sm text-red-200/90">
              {status.gestisceMemoria === false
                ? `Il server non risponde${status.error ? `: ${status.error}` : ''}. Controlla l'URL nelle impostazioni.`
                : `Ollama non è attivo${status.error ? `: ${status.error}` : ''}. Avvialo e controlla l'URL nelle impostazioni.`}
            </p>
          )}
          {status?.online && model && status.models.length > 0 && !status.models.includes(model) && (
            <p className="mb-2 px-3 text-sm text-amber-100/90">
              {status.gestisceMemoria === false
                ? `Il modello «${model}» non risulta su questo server.`
                : `Il modello «${model}» non è installato. Nel Terminale: ollama pull ${model}`}
            </p>
          )}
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
            documento={documento}
            onDocumento={onDocumento}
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
          />
          <p className="hidden px-3 pt-2 text-center text-[11px] text-white/50 sm:block">
            Modello locale · la ricerca web usa DuckDuckGo, senza chiave · Invio invia, Maiusc+Invio va a capo
          </p>
        </div>
      </div>
    </section>
  )
}

function SuggerimentoHome() {
  const [mostra, setMostra] = useState(false)

  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    const sola =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    setMostra(ios && !sola && !window.lume)
  }, [])

  if (!mostra) return null
  return (
    <p className="bg-[#141414] px-4 py-2 text-center text-[12px] leading-4 text-white/55 md:hidden">
      I tasti di Safari spariscono se apri Lume dall’icona sulla Home. Condividi, poi Aggiungi a Home.
    </p>
  )
}

function Empty({
  quadernoNome,
  onPick,
  onDigest
}: {
  quadernoNome?: string
  onPick: (text: string) => void
  onDigest: () => void
}) {
  const ideas = [
    'Spiegami in due frasi cosa sai fare',
    'Digest: notizie sull\'energia in Italia oggi'
  ]
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-1 pb-10 text-center md:pb-16">
      <Mark size={44} accesa />
      {quadernoNome && <p className="mt-4 text-xs text-white/50">{quadernoNome}</p>}
      <h1 className="mt-5 text-[1.7rem] font-semibold tracking-tight sm:text-4xl">Cosa vuoi sapere?</h1>
      <p className="mt-3 max-w-md text-sm text-white/45">
        Il modello gira su questo Mac con Ollama. Attiva la ricerca web quando ti servono fonti aggiornate.
      </p>
      <div className="mt-6 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
        <button
          type="button"
          onClick={onDigest}
          className="rounded-2xl border border-white/10 px-4 py-3 text-left text-[15px] text-white/75 hover:bg-white/10 sm:rounded-full sm:px-3 sm:py-1.5 sm:text-center sm:text-sm"
        >
          Digest di oggi
        </button>
        {ideas.map((idea) => (
          <button
            key={idea}
            type="button"
            onClick={() => onPick(idea)}
            className="rounded-2xl border border-white/10 px-4 py-3 text-left text-[15px] text-white/75 hover:bg-white/10 sm:rounded-full sm:px-3 sm:py-1.5 sm:text-center sm:text-sm"
          >
            {idea}
          </button>
        ))}
      </div>
    </div>
  )
}

function pesaChat(conversation: Conversation): number {
  return conversation.messages.reduce(
    (totale, message) => totale + message.content.length + (message.documento?.testo.length || 0),
    0
  )
}

function convieneCompattare(conversation: Conversation): boolean {
  if (conversation.messages.length < 2) return false
  if (conversation.contestoCompatto) return true
  if (conversation.messages.length >= 4) return true
  if (conversation.messages.some((message) => message.documento)) return true
  return pesaChat(conversation) >= 2000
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
  canEdit,
  canRetry,
  onEdit,
  onRetry,
  onSeguito,
  onMemoria
}: {
  message: UiMessage
  streaming: boolean
  canEdit: boolean
  canRetry: boolean
  onEdit: () => void
  onRetry: () => void
  onSeguito: (text: string) => void
  onMemoria: (tieni: boolean) => void
}) {
  const [copied, setCopied] = useState(false)
  const [condiviso, setCondiviso] = useState('')
  const [letta, setLetta] = useState(() => inLettura(message.id))
  useEffect(() => suLettura(() => setLetta(inLettura(message.id))), [message.id])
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
        <div className="selezionabile max-w-[88%] whitespace-pre-wrap rounded-[22px] bg-[#1c1c1c] px-4 py-3 text-[16px] leading-7 md:text-[15px]">
          {message.image && (
            <img src={message.image} alt="" className={`max-h-64 rounded-xl object-cover ${message.content || message.documento ? 'mb-2' : ''}`} />
          )}
          {message.documento && (
            <details className="mb-2">
              <summary className="cursor-pointer text-sm text-white/70">
                {message.documento.nome}
                {message.documento.tagliato ? ' · testo accorciato' : ''}
              </summary>
              <p className="selezionabile mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap text-xs leading-5 text-white/60">{message.documento.testo}</p>
            </details>
          )}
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
      {!!message.traces?.length && (
        <div className="mb-3 space-y-1.5">
          {message.traces.map((trace) => (
            <Trace key={trace.id} trace={trace} />
          ))}
        </div>
      )}
      {message.thinking && (
        <details className="mb-3 rounded-xl bg-white/[0.04] px-3 py-2 text-sm text-white/55">
          <summary className="cursor-pointer select-none">Ragionamento</summary>
          <p className="mt-2 whitespace-pre-wrap text-xs leading-5">{message.thinking}</p>
        </details>
      )}
      {message.content && <MarkdownView text={message.content} streaming={streaming} />}
      <Fonti message={message} />
      {message.error && <p className="mt-2 text-sm text-red-300">{message.error}</p>}
      {canRetry && !!message.seguiti?.length && (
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
      {canRetry && message.memoria?.stato === 'proposta' && (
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
      {!streaming && message.content && (
        <div className="mt-2 flex flex-wrap gap-1">
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              if (!copiaTesto(message.content)) return
              setCopied(true)
            }}
          >
            {copied ? 'Copiato' : 'Copia'}
          </button>
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              void condividiTesto(message.content).then((esito) => {
                if (esito === 'copiato') setCondiviso('Copiato')
              })
            }}
          >
            {condiviso || 'Condividi'}
          </button>
          {canRetry && (
            <button
              type="button"
              aria-pressed={letta}
              className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
              onClick={() => leggiVoce(message.id, message.content)}
            >
              {letta ? 'Stop' : 'Leggi'}
            </button>
          )}
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              const name = message.content.split('\n').find((line) => line.trim()) || 'risposta'
              void window.lume.exportMarkdown(name.replace(/^#+\s*/, ''), message.content)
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

function fontiMessaggio(message: UiMessage): { title: string; url: string }[] {
  const seen = new Set<string>()
  const out: { title: string; url: string }[] = []
  const add = (url: string, title?: string) => {
    const clean = url.replace(/[.,;]+$/, '')
    if (!clean.startsWith('http') || seen.has(clean)) return
    seen.add(clean)
    let host = clean
    try {
      host = new URL(clean).hostname.replace(/^www\./, '')
    } catch {
      /* l'url resta il titolo */
    }
    out.push({ url: clean, title: title?.trim() || host })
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
    <div className="mt-3">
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
      await navigator.share({ title: 'Lume', text })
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
          if (event.key === 'Escape') onClose()
        }}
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
