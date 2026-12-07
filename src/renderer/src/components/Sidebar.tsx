import { useState } from 'react'
import type { Conversation, OllamaStatus } from '../../../shared/types'
import { Mark } from './Mark'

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
  const [menu, setMenu] = useState<string | null>(null)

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
    <aside className="flex h-full w-[272px] shrink-0 flex-col border-r border-white/10 bg-[#0c0c0c]">
      <div className="app-drag flex h-[52px] items-end px-4 pb-2 pl-20">
        <div className="app-no-drag flex items-center gap-2 text-[15px] tracking-tight">
          <Mark />
          <span className="font-semibold">Lume</span>
        </div>
      </div>
      <div className="px-3 pb-2">
        <button
          type="button"
          onClick={onNew}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-white/90 hover:bg-white/10"
        >
          <span className="text-lg leading-none">+</span>
          Nuova chat
        </button>
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto px-2 pb-3" aria-label="Conversazioni">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="px-3 pb-1 text-[11px] uppercase tracking-wide text-white/35">{group.label}</div>
            <ul className="space-y-0.5">
              {group.items.map((conversation) => {
                const active = conversation.id === activeId
                return (
                  <li key={conversation.id} className="relative">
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
                          className="w-full rounded-lg border border-white/15 bg-black px-3 py-2 text-sm outline-none"
                          aria-label="Nuovo titolo"
                        />
                      </form>
                    ) : (
                      <div
                        className={`flex items-center gap-1 rounded-lg pr-1 ${
                          active ? 'bg-white/10 text-white' : 'text-white/75 hover:bg-white/[0.06]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setMenu(null)
                            onSelect(conversation.id)
                          }}
                          onDoubleClick={() => {
                            setEditing(conversation.id)
                            setDraft(conversation.title)
                          }}
                          className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm"
                        >
                          {conversation.title}
                        </button>
                        {streamingConversationId === conversation.id && (
                          <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white" aria-label="In generazione" />
                        )}
                        <button
                          type="button"
                          aria-label="Azioni conversazione"
                          className="rounded px-2 py-1 text-white/40 hover:bg-white/10 hover:text-white"
                          onClick={() => setMenu(menu === conversation.id ? null : conversation.id)}
                        >
                          ···
                        </button>
                      </div>
                    )}
                    {menu === conversation.id && (
                      <div className="absolute right-2 top-10 z-10 w-36 rounded-xl border border-white/10 bg-[#1a1a1a] p-1 text-sm shadow-xl">
                        <button
                          type="button"
                          className="block w-full rounded-lg px-3 py-1.5 text-left hover:bg-white/10"
                          onClick={() => {
                            setDraft(conversation.title)
                            setEditing(conversation.id)
                            setMenu(null)
                          }}
                        >
                          Rinomina
                        </button>
                        <button
                          type="button"
                          className="block w-full rounded-lg px-3 py-1.5 text-left text-red-300 hover:bg-white/10"
                          onClick={() => {
                            setMenu(null)
                            onDelete(conversation.id)
                          }}
                        >
                          Elimina
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
        {conversations.length === 0 && (
          <p className="px-3 text-sm text-white/35">Le chat restano su questo Mac.</p>
        )}
      </nav>
      <div className="space-y-1 border-t border-white/10 p-3">
        <div className="flex items-center gap-2 px-2 py-1 text-xs text-white/70" role="status">
          <span className={`h-2 w-2 rounded-full ${!status || !online ? 'bg-red-400' : loaded ? 'bg-emerald-400' : 'bg-amber-300'}`} />
          <span className="truncate">{statusText}</span>
        </div>
        {online && !loaded && model && (
          <p className="px-2 text-[11px] leading-4 text-amber-100/80">
            «{model}» non è in memoria. La prima risposta lo carica.
          </p>
        )}
        {!online && status?.error && <p className="px-2 text-[11px] leading-4 text-red-200/80">{status.error}</p>}
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-white/75 hover:bg-white/10"
        >
          Impostazioni
        </button>
      </div>
    </aside>
  )
}
