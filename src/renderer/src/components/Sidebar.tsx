import { useEffect, useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { MoreHorizontal, Pencil, Plus, Settings, Trash2 } from 'lucide-react'
import type { Conversation, OllamaStatus, RemoteInfo } from '../../../shared/types'
import { Mark } from './Mark'

function Rete() {
  const [info, setInfo] = useState<RemoteInfo | null>(null)
  const [copiato, setCopiato] = useState('')

  useEffect(() => {
    if (!window.lume.remoteInfo) return
    let stop = false
    const pull = () => {
      void window.lume.remoteInfo?.().then((next) => {
        if (!stop) setInfo(next)
      })
    }
    pull()
    const timer = window.setInterval(pull, 3000)
    return () => {
      stop = true
      window.clearInterval(timer)
    }
  }, [])

  if (!info || info.role !== 'host') return null
  const voci = [
    info.publicLink ? { id: 'pubblico', label: 'Copia link per gli altri computer', value: info.publicLink } : null,
    info.lanLink ? { id: 'rete', label: 'Copia link nella rete di casa', value: info.lanLink } : null
  ].filter((voce): voce is { id: string; label: string; value: string } => voce !== null)
  if (!voci.length) return null

  return (
    <div className="px-2 pb-1">
      {voci.map((voce) => (
        <button
          key={voce.id}
          type="button"
          className="w-full rounded-lg px-2 py-1.5 text-left text-xs text-white/55 hover:bg-white/10 hover:text-white"
          onClick={() => {
            void navigator.clipboard.writeText(voce.value).then(() => {
              setCopiato(voce.id)
              window.setTimeout(() => setCopiato(''), 1500)
            })
          }}
        >
          {copiato === voce.id ? 'Link copiato' : voce.label}
        </button>
      ))}
    </div>
  )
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

export function Sidebar({
  conversations,
  activeId,
  status,
  model,
  streamingConversationId,
  onNew,
  onSelect,
  onRename,
  onDelete,
  onOpenSettings
}: {
  conversations: Conversation[]
  activeId: string | null
  status: OllamaStatus | null
  model: string
  streamingConversationId: string | null
  onNew: () => void
  onSelect: (id: string) => void
  onRename: (id: string, title: string) => void
  onDelete: (id: string) => void
  onOpenSettings: () => void
}) {
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  const groups: { label: string; items: Conversation[] }[] = []
  for (const conversation of conversations) {
    const label = groupLabel(conversation.updatedAt)
    const current = groups.find((group) => group.label === label)
    if (current) current.items.push(conversation)
    else groups.push({ label, items: [conversation] })
  }

  const online = status?.online === true
  const loaded = online && status.loaded.some((name) => name === model || name.startsWith(`${model}`) || model.startsWith(name))
  const statusText = !status ? 'Controllo Ollama…' : !online ? 'Ollama non attivo' : loaded ? 'Ollama attivo' : 'Modello non caricato'

  return (
    <aside className="flex h-full w-[268px] shrink-0 flex-col border-r border-white/[0.06] bg-[#0c0c0c]">
      <div className="app-drag h-[52px] shrink-0" />
      <div className="px-3 pb-2">
        <div className="mb-2 flex items-center gap-2 px-2">
          <Mark size={18} />
          <span className="text-[15px] font-semibold tracking-tight">Lume</span>
        </div>
        <button
          type="button"
          onClick={onNew}
          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm text-white/90 hover:bg-white/10"
        >
          <Plus size={16} strokeWidth={1.75} />
          Nuova chat
        </button>
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto px-2 pb-3" aria-label="Conversazioni">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wide text-white/35">{group.label}</div>
            <ul className="space-y-0.5">
              {group.items.map((conversation) => {
                const active = conversation.id === activeId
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
                          onClick={() => onSelect(conversation.id)}
                          onDoubleClick={() => {
                            setEditing(conversation.id)
                            setDraft(conversation.title)
                          }}
                          className="min-w-0 flex-1 truncate px-2.5 py-2 text-left text-sm"
                        >
                          {conversation.title}
                        </button>
                        {streamingConversationId === conversation.id && (
                          <span className="mr-1 h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white" aria-label="In generazione" />
                        )}
                        <DropdownMenu.Root>
                          <DropdownMenu.Trigger asChild>
                            <button
                              type="button"
                              aria-label="Azioni conversazione"
                              className="mr-1 rounded-md p-1 text-white/45 opacity-0 hover:bg-white/10 hover:text-white focus:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100"
                            >
                              <MoreHorizontal size={16} />
                            </button>
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content
                              align="end"
                              sideOffset={4}
                              className="z-20 w-36 rounded-xl border border-white/10 bg-[#1a1a1a] p-1 text-sm shadow-xl"
                            >
                              <DropdownMenu.Item
                                className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none data-[highlighted]:bg-white/10"
                                onSelect={() => {
                                  setDraft(conversation.title)
                                  setEditing(conversation.id)
                                }}
                              >
                                <Pencil size={14} />
                                Rinomina
                              </DropdownMenu.Item>
                              <DropdownMenu.Item
                                className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-red-300 outline-none data-[highlighted]:bg-white/10"
                                onSelect={() => onDelete(conversation.id)}
                              >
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
              })}
            </ul>
          </div>
        ))}
        {conversations.length === 0 && <p className="px-2.5 text-sm text-white/35">Le chat restano su questo Mac.</p>}
      </nav>
      <div className="space-y-1 border-t border-white/[0.06] p-2">
        <div className="flex items-center gap-2 px-2 py-1 text-xs text-white/65" role="status">
          <span className={`h-1.5 w-1.5 rounded-full ${!status || !online ? 'bg-red-400' : loaded ? 'bg-emerald-400' : 'bg-amber-300'}`} />
          <span className="truncate">{statusText}</span>
        </div>
        {online && !loaded && model && (
          <p className="px-2 text-[11px] leading-4 text-amber-100/80">«{model}» non è in memoria. La prima risposta lo carica.</p>
        )}
        {!online && status?.error && <p className="px-2 text-[11px] leading-4 text-red-200/80">{status.error}</p>}
        <Rete />
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-white/75 hover:bg-white/10"
        >
          <Settings size={15} strokeWidth={1.75} />
          Impostazioni
        </button>
      </div>
    </aside>
  )
}
