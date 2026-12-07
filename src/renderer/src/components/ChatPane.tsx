import { useEffect, useRef } from 'react'
import { Menu } from 'lucide-react'
import type { Conversation, OllamaStatus, ToolTrace, UiMessage } from '../../../shared/types'
import { Composer } from './Composer'
import { Mark } from './Mark'
import { MarkdownView } from './MarkdownView'

export function ChatPane({
  conversation,
  status,
  draft,
  onDraft,
  busy,
  activity,
  streamingMessageId,
  onSend,
  onStop,
  onMode,
  onModel,
  onWebSearch,
  think,
  onThink,
  onOpenMenu
}: {
  conversation: Conversation | null
  status: OllamaStatus | null
  draft: string
  onDraft: (value: string) => void
  busy: boolean
  activity: string
  streamingMessageId: string | null
  onSend: (text?: string) => void
  onStop: () => void
  onMode: (mode: Conversation['mode']) => void
  onModel: (model: string) => void
  onWebSearch: (value: boolean) => void
  think: boolean
  onThink: (value: boolean) => void
  onOpenMenu: () => void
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
    <section className="flex min-w-0 flex-1 flex-col bg-[#0a0a0a]">
      <div className="app-drag hidden h-[52px] shrink-0 md:block" />
      <header className="relative shrink-0 border-b border-white/[0.06] bg-[#0c0c0c] pt-[env(safe-area-inset-top)] md:hidden">
        <div className="relative flex h-14 items-center px-1">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Conversazioni"
            className="grid h-11 w-11 place-items-center rounded-full text-white"
          >
            <Menu size={22} />
          </button>
          <h1 className="pointer-events-none absolute inset-x-14 truncate text-center text-[15px] font-medium">
            {conversation?.title || 'Lume'}
          </h1>
        </div>
      </header>
      <div
        ref={scroller}
        className="flex-1 overflow-y-auto"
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
            />
          ) : (
            <div className="space-y-5 pt-4 md:space-y-7 md:pt-2">
              {conversation.messages.map((message) => (
                <Message
                  key={message.id}
                  message={message}
                  streaming={message.id === streamingMessageId}
                />
              ))}
              {busy && activity && <p className="text-sm text-white/45">{activity}</p>}
            </div>
          )}
        </div>
      </div>
      <div className="px-0 pb-[env(safe-area-inset-bottom)] sm:px-4 sm:pb-4">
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
          <p className="hidden px-3 pt-2 text-center text-[11px] text-white/30 sm:block">
            Modello locale · la ricerca web usa DuckDuckGo, senza chiave · Invio invia, Maiusc+Invio va a capo
          </p>
        </div>
      </div>
    </section>
  )
}

function Empty({ onPick }: { onPick: (text: string) => void }) {
  const ideas = [
    'Spiegami in due frasi cosa sai fare',
    'Digest: notizie sull\'energia in Italia oggi'
  ]
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-1 pb-10 text-center md:pb-16">
      <Mark size={44} />
      <h1 className="mt-5 text-[1.7rem] font-semibold tracking-tight sm:text-4xl">Cosa vuoi sapere?</h1>
      <p className="mt-3 max-w-md text-sm text-white/45">
        Il modello gira su questo Mac con Ollama. Attiva la ricerca web quando ti servono fonti aggiornate.
      </p>
      <div className="mt-6 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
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

function Message({ message, streaming }: { message: UiMessage; streaming: boolean }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] whitespace-pre-wrap rounded-[22px] bg-[#1c1c1c] px-4 py-2.5 text-[16px] leading-relaxed md:text-[15px]">
          {message.content}
        </div>
      </div>
    )
  }

  return (
    <article className="text-[16px] leading-7 md:text-[15.5px]">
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
      {message.error && <p className="mt-2 text-sm text-red-300">{message.error}</p>}
      {!streaming && message.content && (
        <button
          type="button"
          className="mt-2 rounded-lg px-2 py-1 text-xs text-white/40 hover:bg-white/10 hover:text-white"
          onClick={() => {
            const name = message.content.split('\n').find((line) => line.trim()) || 'risposta'
            void window.lume.exportMarkdown(name.replace(/^#+\s*/, ''), message.content)
          }}
        >
          Esporta .md
        </button>
      )}
    </article>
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
