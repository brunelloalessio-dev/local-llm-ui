import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  ListChecks,
  MoreHorizontal,
  Newspaper,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  Trash2,
  X
} from 'lucide-react'
import { PROVE } from '../../../shared/prove'
import { MAX_PROGETTI, progettiDi, quadernoBase } from '../../../shared/quaderni'
import { Installa } from './Installa'
import type { Conversation, OllamaStatus, Quaderno } from '../../../shared/types'
import { Mark } from './Mark'
import { NomeFioca } from './NomeFioca'

function estratto(conversation: Conversation, filtro: string): string {
  for (const message of conversation.messages) {
    const pezzi = [message.content, ...(message.versioni || []).map((versione) => versione.content)]
    for (const pezzo of pezzi) {
      const basso = pezzo.toLocaleLowerCase('it')
      const at = basso.indexOf(filtro)
      if (at < 0) continue
      const da = Math.max(0, at - 28)
      const testo = pezzo.slice(da, at + filtro.length + 42).replace(/\s+/g, ' ').trim()
      return da > 0 ? `…${testo}` : testo
    }
  }
  return ''
}

function groupLabel(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const start = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  const day = start(now)
  const then = start(date)
  const diff = Math.round((day - then) / 86400000)
  if (diff <= 0) return 'Oggi'
  if (diff === 1) return 'Ieri'
  if (diff < 7) return 'Ultimi 7 giorni'
  return 'Precedenti'
}

const CARTELLE = 'lume-cartelle'
const VOCE = 'flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none data-[disabled]:cursor-default data-[disabled]:text-white/30 data-[highlighted]:bg-white/10'
const MENU = 'z-20 w-48 rounded-xl border border-white/10 bg-[#1a1a1a] p-1 text-sm shadow-xl'
const PUNTINI = 'rounded-md p-1 text-white/45 opacity-100 hover:bg-white/10 hover:text-white focus:opacity-100 md:opacity-0 md:group-hover:opacity-100 data-[state=open]:opacity-100'

/** Quali cartelle sono aperte, ricordate su questo dispositivo. */
function cartelleRicordate(): Record<string, boolean> {
  try {
    const lette = JSON.parse(localStorage.getItem(CARTELLE) || '{}') as unknown
    return lette && typeof lette === 'object' ? (lette as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

export function Sidebar({
  quaderni,
  onNewIn,
  onProgetto,
  onSposta,
  conversations,
  activeId,
  status,
  model,
  streamingConversationId,
  onNew,
  onSelect,
  onRename,
  onDelete,
  onFissa,
  onDigest,
  onAutomazioni,
  onUnload,
  unloading,
  onOpenSettings,
  proveFatte,
  onProve,
  onClose
}: {
  quaderni: Quaderno[]
  onNewIn: (progettoId: string) => void
  /** Apre le istruzioni di un progetto; senza id ne crea uno. */
  onProgetto: (id: string) => void
  onSposta: (conversationId: string, quadernoId: string) => void
  conversations: Conversation[]
  activeId: string | null
  status: OllamaStatus | null
  model: string
  streamingConversationId: string | null
  onNew: () => void
  onSelect: (id: string, cerca?: string) => void
  onRename: (id: string, title: string) => void
  onDelete: (id: string) => void
  onFissa: (id: string, fissata: boolean) => void
  onDigest: () => void
  onAutomazioni?: () => void
  onUnload: () => void
  unloading: boolean
  onOpenSettings: () => void
  proveFatte: number
  onProve: () => void
  onClose: () => void
}) {
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const filtro = query.trim().toLocaleLowerCase('it')
  const visibili = (filtro
    ? conversations.filter((conversation) => conversation.title.toLocaleLowerCase('it').includes(filtro) || Boolean(estratto(conversation, filtro)))
    : conversations
  ).slice().sort((a, b) => {
    const fa = a.fissata ? 1 : 0
    const fb = b.fissata ? 1 : 0
    if (fa !== fb) return fb - fa
    return b.updatedAt - a.updatedAt
  })
  const fissate = conversations.filter((conversation) => conversation.fissata).length

  const base = quadernoBase(quaderni)
  const progetti = progettiDi(quaderni)
  const inCartella = (conversation: Conversation) => progetti.some((progetto) => progetto.id === conversation.quadernoId)

  // Cercando, le cartelle spariscono: i risultati stanno tutti in un elenco solo.
  const groups: { label: string; items: Conversation[] }[] = []
  for (const conversation of visibili) {
    if (!filtro && !conversation.fissata && inCartella(conversation)) continue
    const label = conversation.fissata ? 'Fissate' : groupLabel(conversation.updatedAt)
    const current = groups.find((group) => group.label === label)
    if (current) current.items.push(conversation)
    else groups.push({ label, items: [conversation] })
  }
  const inCima = filtro ? [] : groups.filter((group) => group.label === 'Fissate')
  const sotto = filtro ? groups : groups.filter((group) => group.label !== 'Fissate')

  const [aperte, setAperte] = useState(cartelleRicordate)
  const attivaIn = conversations.find((conversation) => conversation.id === activeId)?.quadernoId
  // Mai toccata: aperta se ci sei dentro, o se è vuota e serve sapere come cominciare.
  const eAperta = (id: string) =>
    aperte[id] ?? (id === attivaIn || !conversations.some((conversation) => conversation.quadernoId === id))
  function segna(id: string, aperta: boolean) {
    const nuove = { ...aperte, [id]: aperta }
    setAperte(nuove)
    localStorage.setItem(CARTELLE, JSON.stringify(nuove))
  }

  function riga(conversation: Conversation) {
    const active = conversation.id === activeId
    const pezzo = filtro && !conversation.title.toLocaleLowerCase('it').includes(filtro) ? estratto(conversation, filtro) : ''
    const dove = inCartella(conversation) ? conversation.quadernoId : base.id
    return (
      <li key={conversation.id}>
        {editing === conversation.id ? (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              onRename(conversation.id, draft)
              setEditing(null)
            }}
          >
            <input
              autoFocus
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={() => {
                onRename(conversation.id, draft)
                setEditing(null)
              }}
              className="w-full rounded-lg border border-white/15 bg-black px-2.5 py-2 text-sm outline-none"
              aria-label="Nuovo titolo"
            />
          </form>
        ) : (
          <div
            className={`group flex items-center rounded-lg ${
              active ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/[0.06]'
            }`}
          >
            <button
              type="button"
              onClick={() => onSelect(conversation.id, pezzo ? query.trim() : '')}
              onDoubleClick={() => {
                setEditing(conversation.id)
                setDraft(conversation.title)
              }}
              className="press flex min-w-0 flex-1 flex-col items-start px-3 py-3 text-left text-base md:px-2.5 md:py-2 md:text-sm"
              aria-label={conversation.fissata ? `${conversation.title}, fissata` : undefined}
            >
              <span className="flex w-full min-w-0 items-center gap-1.5">
                {conversation.fissata && <Pin size={12} className="shrink-0 text-[#f4efe6]" aria-hidden />}
                <span className="truncate">{conversation.title}</span>
              </span>
              {pezzo && <span className="mt-0.5 w-full truncate text-xs text-white/40">{pezzo}</span>}
            </button>
            {streamingConversationId === conversation.id && (
              <span className="mr-1 h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white" aria-label="In generazione" />
            )}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button type="button" aria-label="Azioni conversazione" className={`mr-1 ${PUNTINI}`}>
                  <MoreHorizontal size={16} />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={4}
                  className={`${MENU} max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto`}
                >
                  <DropdownMenu.Item
                    className={VOCE}
                    disabled={!conversation.fissata && fissate >= 2}
                    onSelect={() => onFissa(conversation.id, !conversation.fissata)}
                  >
                    <Pin size={14} />
                    {conversation.fissata ? 'Togli dalla cima' : fissate >= 2 ? 'Già due in cima' : 'Fissa in cima'}
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    className={VOCE}
                    onSelect={() => {
                      setDraft(conversation.title)
                      setEditing(conversation.id)
                    }}
                  >
                    <Pencil size={14} />
                    Rinomina
                  </DropdownMenu.Item>
                  {/* Voci in fila e non un sottomenu: sul telefono un sottomenu si chiude prima di toccarlo. */}
                  {progetti.length > 0 && (
                    <>
                      <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
                      <DropdownMenu.Label className="px-2.5 py-1 text-[11px] uppercase tracking-wide text-white/40">
                        Sposta in
                      </DropdownMenu.Label>
                      {progetti
                        .filter((progetto) => progetto.id !== dove)
                        .map((progetto) => (
                          <DropdownMenu.Item
                            key={progetto.id}
                            className={VOCE}
                            onSelect={() => {
                              segna(progetto.id, true)
                              onSposta(conversation.id, progetto.id)
                            }}
                          >
                            <Folder size={14} className="shrink-0" />
                            <span className="truncate">{progetto.nome}</span>
                          </DropdownMenu.Item>
                        ))}
                      {dove !== base.id && (
                        <DropdownMenu.Item className={VOCE} onSelect={() => onSposta(conversation.id, base.id)}>
                          <FolderInput size={14} />
                          Fuori dai progetti
                        </DropdownMenu.Item>
                      )}
                      <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
                    </>
                  )}
                  <DropdownMenu.Item className={`${VOCE} text-red-300`} onSelect={() => onDelete(conversation.id)}>
                    <Trash2 size={14} />
                    Elimina
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        )}
      </li>
    )
  }

  const gruppo = (group: { label: string; items: Conversation[] }) => (
    <div key={group.label}>
      <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wide text-white/50">{group.label}</div>
      <ul className="space-y-0.5">{group.items.map(riga)}</ul>
    </div>
  )

  const online = status?.online === true
  const memoria = status?.gestisceMemoria !== false
  const loaded =
    online && (!memoria || status.loaded.some((name) => name === model || name.startsWith(`${model}`) || model.startsWith(name)))
  const statusText = !status
    ? 'Controllo…'
    : !online
      ? memoria
        ? 'Ollama non attivo'
        : 'Server non attivo'
      : !memoria
        ? 'Server attivo'
        : loaded
          ? 'Ollama attivo'
          : 'Modello non caricato'

  return (
    <aside className="flex h-full w-full shrink-0 flex-col border-r border-white/[0.06] bg-[#0c0c0c] pt-[env(safe-area-inset-top)] md:w-[268px]">
      <div className="app-drag hidden h-[52px] shrink-0 md:block" />
      <div className="flex items-center justify-between px-4 pb-2 pt-3 md:hidden">
        <div className="flex items-center gap-2">
          <Mark size={22} />
          <NomeFioca className="text-lg font-semibold tracking-tight" />
        </div>
        <button type="button" onClick={onClose} aria-label="Chiudi" className="grid h-11 w-11 place-items-center rounded-full text-white/80 hover:bg-white/10">
          <X size={20} />
        </button>
      </div>
      <div className="px-3 pb-2">
        <div className="mb-2 hidden items-center gap-2 px-2 md:flex">
          <Mark size={18} />
          <NomeFioca className="text-[15px] font-semibold tracking-tight" />
        </div>
        <button
          type="button"
          onClick={onNew}
          className="press flex w-full items-center gap-2 rounded-2xl px-3 py-3 text-left text-base text-white/90 hover:bg-white/10 md:rounded-xl md:px-2.5 md:py-2 md:text-sm"
        >
          <Plus size={16} strokeWidth={1.75} />
          Nuova chat
        </button>
        <button
          type="button"
          onClick={onDigest}
          disabled={streamingConversationId !== null}
          className="press mt-1 flex w-full items-center gap-2 rounded-2xl px-3 py-3 text-left text-base text-white/80 hover:bg-white/10 disabled:opacity-40 md:rounded-xl md:px-2.5 md:py-2 md:text-sm"
        >
          <Newspaper size={16} strokeWidth={1.75} />
          Digest di oggi
        </button>
        {onAutomazioni && (
          <button
            type="button"
            onClick={onAutomazioni}
            className="press mt-1 flex w-full items-center gap-2 rounded-2xl px-3 py-3 text-left text-base text-white/80 hover:bg-white/10 md:rounded-xl md:px-2.5 md:py-2 md:text-sm"
          >
            <Clock size={16} strokeWidth={1.75} />
            Automazioni
          </button>
        )}
        <label className="mt-2 flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 md:rounded-lg md:py-1.5">
          <Search size={14} className="shrink-0 text-white/35" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cerca"
            aria-label="Cerca titolo e messaggi"
            className="w-full bg-transparent text-base text-white outline-none placeholder:text-white/35 md:text-sm"
          />
        </label>
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto px-2 pb-3" aria-label="Conversazioni">
        {inCima.map(gruppo)}
        {!filtro && (
          <div>
            <div className="flex items-center justify-between pb-1 pl-2.5 pr-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-white/50">Progetti</span>
              <button
                type="button"
                onClick={() => onProgetto('')}
                // Oltre il massimo il nuovo si perderebbe in silenzio.
                disabled={progetti.length >= MAX_PROGETTI}
                aria-label="Nuovo progetto"
                title={progetti.length >= MAX_PROGETTI ? `Al massimo ${MAX_PROGETTI} progetti` : 'Nuovo progetto'}
                className="grid h-9 w-9 place-items-center rounded-md text-white/55 hover:bg-white/10 hover:text-white disabled:opacity-30 md:h-6 md:w-6"
              >
                <FolderPlus size={15} strokeWidth={1.75} />
              </button>
            </div>
            {progetti.length === 0 && (
              <p className="px-2.5 text-xs leading-5 text-white/35">Una cartella di chat con le sue istruzioni.</p>
            )}
            <ul className="space-y-0.5">
              {progetti.map((progetto) => {
                const aperta = eAperta(progetto.id)
                const dentro = visibili.filter((conversation) => conversation.quadernoId === progetto.id && !conversation.fissata)
                const scrive = dentro.some((conversation) => conversation.id === streamingConversationId)
                return (
                  <li key={progetto.id}>
                    <div className="group flex items-center rounded-lg text-white/85 hover:bg-white/[0.06]">
                      <button
                        type="button"
                        aria-expanded={aperta}
                        onClick={() => segna(progetto.id, !aperta)}
                        className="press flex min-w-0 flex-1 items-center gap-1.5 px-2 py-3 text-left text-base md:py-1.5 md:text-sm"
                      >
                        {aperta ? <ChevronDown size={14} className="shrink-0 text-white/45" /> : <ChevronRight size={14} className="shrink-0 text-white/45" />}
                        {aperta ? <FolderOpen size={15} strokeWidth={1.75} className="shrink-0" /> : <Folder size={15} strokeWidth={1.75} className="shrink-0" />}
                        <span className="truncate">{progetto.nome}</span>
                        {!aperta && scrive && <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white" aria-label="In generazione" />}
                      </button>
                      <DropdownMenu.Root>
                        <DropdownMenu.Trigger asChild>
                          <button type="button" aria-label={`Azioni del progetto ${progetto.nome}`} className={PUNTINI}>
                            <MoreHorizontal size={16} />
                          </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                          <DropdownMenu.Content align="end" sideOffset={4} className={MENU}>
                            <DropdownMenu.Item className={VOCE} onSelect={() => onProgetto(progetto.id)}>
                              <Pencil size={14} />
                              Istruzioni
                            </DropdownMenu.Item>
                          </DropdownMenu.Content>
                        </DropdownMenu.Portal>
                      </DropdownMenu.Root>
                      <button
                        type="button"
                        onClick={() => {
                          segna(progetto.id, true)
                          onNewIn(progetto.id)
                        }}
                        aria-label={`Nuova chat in ${progetto.nome}`}
                        title="Nuova chat in questo progetto"
                        className="mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-md text-white/70 hover:bg-white/10 hover:text-white md:h-6 md:w-6"
                      >
                        <Plus size={16} strokeWidth={1.75} />
                      </button>
                    </div>
                    {aperta && (
                      <ul className="space-y-0.5 pl-5">
                        {dentro.map(riga)}
                        {dentro.length === 0 && <li className="px-2.5 py-1 text-xs text-white/35">Premi + per iniziare.</li>}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        {sotto.map(gruppo)}
        {conversations.length === 0 && <p className="px-2.5 text-sm text-white/35">Le chat restano sul tuo computer.</p>}
        {conversations.length > 0 && visibili.length === 0 && (
          <p className="px-2.5 text-sm text-white/35">Nessuna chat con questo nome.</p>
        )}
      </nav>
      <div className="space-y-1 border-t border-white/[0.06] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:p-2">
        <div className="flex items-center gap-2 px-2 py-1 text-xs text-white/65" role="status">
          <span className={`h-1.5 w-1.5 rounded-full ${!status || !online ? 'bg-red-400' : loaded ? 'bg-emerald-400' : 'bg-amber-300'}`} />
          <span className="truncate">{statusText}</span>
        </div>
        {online && memoria && !loaded && model && (
          <p className="px-2 text-[11px] leading-4 text-amber-100/80">«{model}» non è in memoria. La prima risposta lo carica.</p>
        )}
        {online && !memoria && (
          <p className="px-2 text-[11px] leading-4 text-white/45">Con questo server la memoria non si libera da qui.</p>
        )}
        {online && memoria && loaded && (
          <button
            type="button"
            onClick={onUnload}
            disabled={unloading || streamingConversationId !== null}
            title="Toglie il modello dalla memoria. La prossima risposta lo ricarica."
            className="w-full rounded-lg px-2 py-1.5 text-left text-xs text-white/55 hover:bg-white/10 hover:text-white disabled:opacity-40"
          >
            {unloading ? 'Libero la memoria…' : 'Libera la memoria'}
          </button>
        )}
        {!online && status?.error && <p className="px-2 text-[11px] leading-4 text-red-200/80">{status.error}</p>}
        <button
          type="button"
          onClick={onProve}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-white/75 hover:bg-white/10"
        >
          <ListChecks size={15} strokeWidth={1.75} />
          Prime prove
          {proveFatte < PROVE.length && (
            <span className="ml-auto text-xs text-white/45">
              {proveFatte}/{PROVE.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-white/75 hover:bg-white/10"
        >
          <Settings size={15} strokeWidth={1.75} />
          Impostazioni
        </button>
        <Installa className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-white/75 hover:bg-white/10" />
      </div>
    </aside>
  )
}
