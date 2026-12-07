import { useEffect, useRef, useState } from 'react'
import { Menu, SquarePen } from 'lucide-react'
import type { Conversation, OllamaStatus, ToolTrace, UiMessage } from '../../../shared/types'
import { Composer } from './Composer'
import { Mark } from './Mark'
import { MarkdownView } from './MarkdownView'

export function ChatPane({
  conversation,
  status,
  draft,
  onDraft,
  image,
  onImage,
  busy,
  activity,
  streamingMessageId,
  onSend,
  onSeguito,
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
  onDigest
}: {
  conversation: Conversation | null
  status: OllamaStatus | null
  draft: string
  onDraft: (value: string) => void
  image: string | null
  onImage: (image: string | null) => void
  busy: boolean
  activity: string
  streamingMessageId: string | null
  onSend: (text?: string) => void
  onSeguito: (text: string) => void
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
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const mode = conversation?.mode ?? 'chat'
  const model = conversation?.model ?? ''
  const webSearch = conversation?.webSearch ?? false
  const online = status?.online !== false

  useEffect(() => {
    const el = scroller.current
    if (!el || !stick.current) return
    el.scrollTop = el.scrollHeight
  }, [conversation?.messages, activity, streamingMessageId])

  return (
    <section className="gesture-y flex min-w-0 flex-1 flex-col bg-[#0a0a0a]">
      <div className="app-drag hidden h-[52px] shrink-0 items-center justify-end pr-3 md:flex">
        <button
          type="button"
          onClick={onNew}
          aria-label="Nuova chat"
          className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
        >
          <SquarePen size={18} />
        </button>
      </div>
      <header className="relative shrink-0 border-b border-white/[0.06] bg-[#0c0c0c] pt-[env(safe-area-inset-top)] md:hidden">
        <div className="relative flex h-14 items-center px-1">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Conversazioni"
            className="press grid h-11 w-11 place-items-center rounded-full text-white"
          >
            <Menu size={22} />
          </button>
          <h1 className="pointer-events-none absolute inset-x-14 truncate text-center text-[15px] font-medium">
            {conversation?.title || 'Lume'}
          </h1>
          <button
            type="button"
            onClick={onNew}
            aria-label="Nuova chat"
            className="press ml-auto grid h-11 w-11 place-items-center rounded-full text-white"
          >
            <SquarePen size={20} />
          </button>
        </div>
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
              onPick={(text) => {
                onDraft(text)
                onSend(text)
              }}
              onDigest={onDigest}
            />
          ) : (
            <div className="space-y-7 pt-5 md:space-y-9 md:pt-3">
              {messaggiConAzioni(conversation.messages, busy).map((item) => (
                <Message
                  key={item.message.id}
                  message={item.message}
                  streaming={item.message.id === streamingMessageId}
                  canEdit={item.canEdit}
                  canRetry={item.canRetry}
                  onEdit={onEditLast}
                  onRetry={onRetryLast}
                  onSeguito={onSeguito}
                  onMemoria={onMemoria}
                />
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
              Ollama non è attivo{status.error ? `: ${status.error}` : ''}. Avvialo e controlla l&apos;URL nelle impostazioni.
            </p>
          )}
          {status?.online && model && !status.models.includes(model) && (
            <p className="mb-2 px-3 text-sm text-amber-100/90">
              Il modello «{model}» non è installato. Nel Terminale: ollama pull {model}
            </p>
          )}
          <Composer
            value={draft}
            onChange={onDraft}
            image={image}
            onImage={onImage}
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

function Empty({ onPick, onDigest }: { onPick: (text: string) => void; onDigest: () => void }) {
  const ideas = [
    'Spiegami in due frasi cosa sai fare',
    'Digest: notizie sull\'energia in Italia oggi'
  ]
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-1 pb-10 text-center md:pb-16">
      <Mark size={44} accesa />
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
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1500)
    return () => window.clearTimeout(timer)
  }, [copied])
  if (message.role === 'user') {
    return (
      <div className="msg-in flex flex-col items-end gap-1">
        <div className="selezionabile max-w-[88%] whitespace-pre-wrap rounded-[22px] bg-[#1c1c1c] px-4 py-3 text-[16px] leading-7 md:text-[15px]">
          {message.image && (
            <img src={message.image} alt="" className={`max-h-64 rounded-xl object-cover ${message.content ? 'mb-2' : ''}`} />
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
    <article className="msg-in text-[16px] leading-8 md:text-[15.5px]">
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
