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
  MoreHorizontal,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  X
} from 'lucide-react'
import { MAX_PROJECTS, projectsOf, baseNotebook } from '../../../../shared/notebooks'
import type { Conversation, OllamaStatus, Notebook } from '../../../../shared/types'
import { Mark } from '../common/Mark'
import { useLanguage } from '../../language'
import { SidebarFooter } from './SidebarFooter'
import { NomeFioca } from '../common/NomeFioca'
import { estratto, type Gruppo, gruppoDi, CARTELLE, cartelleRicordate } from './chatList'

// Classes shared by the menus: one entry, the box, and the three-dots button (on touch screens always visible).
const VOCE = 'flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none data-[disabled]:cursor-default data-[disabled]:text-white/30 data-[highlighted]:bg-white/10'
const MENU = 'z-20 w-48 rounded-xl border border-white/10 bg-[#1a1a1a] p-1 text-sm shadow-xl'
const PUNTINI = 'rounded-md p-1 text-white/45 opacity-100 hover:bg-white/10 hover:text-white focus:opacity-100 md:opacity-0 md:group-hover:opacity-100 data-[state=open]:opacity-100'

/**
 * The left column: new chat, automations, search, project folders and chats by date.
 *
 * @param props.quaderni all notebooks: the base one and the projects
 * @param props.onNewIn starts a chat inside a project
 * @param props.onProgetto opens the instructions of a project; an empty id creates one
 * @param props.onSposta moves a chat to another notebook
 * @param props.conversations all chats
 * @param props.activeId chat on screen
 * @param props.status state of the model server
 * @param props.model model in use
 * @param props.streamingConversationId chat that is being answered, if any
 * @param props.onNew starts a chat
 * @param props.onSelect opens a chat, optionally on the searched words
 * @param props.onRename changes a title
 * @param props.onDelete deletes a chat
 * @param props.onFissa pins or unpins a chat
 * @param props.onAutomazioni opens the automations; absent to hide the entry
 * @param props.onUnload frees the memory used by the model
 * @param props.unloading true while freeing it
 * @param props.onOpenSettings opens Settings
 * @param props.proveFatte how many first steps are done
 * @param props.onProve opens the first steps
 * @param props.onClose closes the drawer on a phone
 * @returns the sidebar
 */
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
  onAutomazioni,
  onUnload,
  unloading,
  onOpenSettings,
  proveFatte,
  onProve,
  onClose
}: {
  quaderni: Notebook[]
  onNewIn: (progettoId: string) => void
  /** Opens the instructions of a project; without an id it creates one. */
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
  onAutomazioni?: () => void
  onUnload: () => void
  unloading: boolean
  onOpenSettings: () => void
  proveFatte: number
  onProve: () => void
  onClose: () => void
}) {
  const { lingua, testi: tutti } = useLanguage()
  const testi = tutti.barra
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const filtro = query.trim().toLocaleLowerCase('it')
  const visibili = (filtro
    ? conversations.filter((conversation) => conversation.title.toLocaleLowerCase('it').includes(filtro) || Boolean(estratto(conversation, filtro)))
    : conversations
  // Pinned chats first, then the most recently changed.
  ).slice().sort((a, b) => {
    const fa = a.fissata ? 1 : 0
    const fb = b.fissata ? 1 : 0
    if (fa !== fb) return fb - fa
    return b.updatedAt - a.updatedAt
  })
  const fissate = conversations.filter((conversation) => conversation.fissata).length

  const base = baseNotebook(quaderni)
  const progetti = projectsOf(quaderni)
  /** Whether a chat sits in a project folder that still exists. @param conversation chat to check */
  const inCartella = (conversation: Conversation) => progetti.some((progetto) => progetto.id === conversation.quadernoId)

  // While searching, folders disappear: all results are in a single list.
  const groups: { id: Gruppo; items: Conversation[] }[] = []
  for (const conversation of visibili) {
    if (!filtro && !conversation.fissata && inCartella(conversation)) continue
    const id = conversation.fissata ? 'fissate' : gruppoDi(conversation.updatedAt)
    const current = groups.find((group) => group.id === id)
    if (current) current.items.push(conversation)
    else groups.push({ id, items: [conversation] })
  }
  const inCima = filtro ? [] : groups.filter((group) => group.id === 'fissate')
  const sotto = filtro ? groups : groups.filter((group) => group.id !== 'fissate')

  const [aperte, setAperte] = useState(cartelleRicordate)
  const attivaIn = conversations.find((conversation) => conversation.id === activeId)?.quadernoId
  // Never touched: open if you are inside it, or if it is empty and you need to see how to start.
  const eAperta = (id: string) =>
    aperte[id] ?? (id === attivaIn || !conversations.some((conversation) => conversation.quadernoId === id))
  /**
   * Opens or closes a project folder and remembers it on this device.
   *
   * @param id project id
   * @param aperta whether it is open
   */
  function segna(id: string, aperta: boolean) {
    const nuove = { ...aperte, [id]: aperta }
    setAperte(nuove)
    localStorage.setItem(CARTELLE, JSON.stringify(nuove))
  }

  /**
   * One chat of the list, with its menu; while renaming, a text field instead.
   *
   * @param conversation chat to show
   * @returns the list item
   */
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
              aria-label={testi.nuovoTitolo}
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
              aria-label={conversation.fissata ? testi.fissata(conversation.title) : undefined}
            >
              <span className="flex w-full min-w-0 items-center gap-1.5">
                {conversation.fissata && <Pin size={12} className="shrink-0 text-[#f4efe6]" aria-hidden />}
                <span className="truncate">{conversation.title}</span>
              </span>
              {pezzo && <span className="mt-0.5 w-full truncate text-xs text-white/40">{pezzo}</span>}
            </button>
            {streamingConversationId === conversation.id && (
              <span className="mr-1 h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white" aria-label={testi.inGenerazione} />
            )}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button type="button" aria-label={testi.azioni} className={`mr-1 ${PUNTINI}`}>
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
                    {conversation.fissata ? testi.togli : fissate >= 2 ? testi.giaDue : testi.fissa}
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    className={VOCE}
                    onSelect={() => {
                      setDraft(conversation.title)
                      setEditing(conversation.id)
                    }}
                  >
                    <Pencil size={14} />
                    {testi.rinomina}
                  </DropdownMenu.Item>
                  {/* Entries in a row and not a submenu: on a phone a submenu closes before you can touch it. */}
                  {progetti.length > 0 && (
                    <>
                      <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
                      <DropdownMenu.Label className="px-2.5 py-1 text-[11px] uppercase tracking-wide text-white/40">
                        {testi.sposta}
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
                          {testi.fuori}
                        </DropdownMenu.Item>
                      )}
                      <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
                    </>
                  )}
                  <DropdownMenu.Item className={`${VOCE} text-red-300`} onSelect={() => onDelete(conversation.id)}>
                    <Trash2 size={14} />
                    {testi.elimina}
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        )}
      </li>
    )
  }

  /**
   * A date heading with its chats.
   *
   * @param group heading key and chats under it
   * @returns the block
   */
  const gruppo = (group: { id: Gruppo; items: Conversation[] }) => (
    <div key={group.id}>
      <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wide text-white/50">{testi.gruppi[group.id]}</div>
      <ul className="space-y-0.5">{group.items.map(riga)}</ul>
    </div>
  )

  return (
    <aside lang={lingua} className="flex h-full w-full shrink-0 flex-col border-r border-white/[0.06] bg-[#0c0c0c] pt-[env(safe-area-inset-top)] md:w-[268px]">
      <div className="app-drag hidden h-[52px] shrink-0 md:block" />
      <div className="flex items-center justify-between px-4 pb-2 pt-3 md:hidden">
        <div className="flex items-center gap-2">
          <Mark size={22} />
          <NomeFioca className="text-lg font-semibold tracking-tight" />
        </div>
        <button type="button" onClick={onClose} aria-label={testi.chiudi} className="grid h-11 w-11 place-items-center rounded-full text-white/80 hover:bg-white/10">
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
          {testi.nuovaChat}
        </button>
        {onAutomazioni && (
          <button
            type="button"
            onClick={onAutomazioni}
            className="press mt-1 flex w-full items-center gap-2 rounded-2xl px-3 py-3 text-left text-base text-white/80 hover:bg-white/10 md:rounded-xl md:px-2.5 md:py-2 md:text-sm"
          >
            <Clock size={16} strokeWidth={1.75} />
            {testi.automazioni}
          </button>
        )}
        <label className="mt-2 flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 md:rounded-lg md:py-1.5">
          <Search size={14} className="shrink-0 text-white/35" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={testi.cerca}
            aria-label={testi.cercaDove}
            className="w-full bg-transparent text-base text-white outline-none placeholder:text-white/35 md:text-sm"
          />
        </label>
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto px-2 pb-3" aria-label={testi.elenco}>
        {inCima.map(gruppo)}
        {!filtro && (
          <div>
            <div className="flex items-center justify-between pb-1 pl-2.5 pr-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-white/50">{testi.progetti}</span>
              <button
                type="button"
                onClick={() => onProgetto('')}
                // Past the maximum the new one would be lost silently.
                disabled={progetti.length >= MAX_PROJECTS}
                aria-label={testi.nuovoProgetto}
                title={progetti.length >= MAX_PROJECTS ? testi.troppiProgetti(MAX_PROJECTS) : testi.nuovoProgetto}
                className="grid h-9 w-9 place-items-center rounded-md text-white/55 hover:bg-white/10 hover:text-white disabled:opacity-30 md:h-6 md:w-6"
              >
                <FolderPlus size={15} strokeWidth={1.75} />
              </button>
            </div>
            {progetti.length === 0 && (
              <p className="px-2.5 text-xs leading-5 text-white/35">{testi.cosEUnProgetto}</p>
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
                        {!aperta && scrive && <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white" aria-label={testi.inGenerazione} />}
                      </button>
                      <DropdownMenu.Root>
                        <DropdownMenu.Trigger asChild>
                          <button type="button" aria-label={testi.azioniProgetto(progetto.nome)} className={PUNTINI}>
                            <MoreHorizontal size={16} />
                          </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                          <DropdownMenu.Content align="end" sideOffset={4} className={MENU}>
                            <DropdownMenu.Item className={VOCE} onSelect={() => onProgetto(progetto.id)}>
                              <Pencil size={14} />
                              {testi.istruzioni}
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
                        aria-label={testi.nuovaChatIn(progetto.nome)}
                        title={testi.nuovaChatQui}
                        className="mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-md text-white/70 hover:bg-white/10 hover:text-white md:h-6 md:w-6"
                      >
                        <Plus size={16} strokeWidth={1.75} />
                      </button>
                    </div>
                    {aperta && (
                      <ul className="space-y-0.5 pl-5">
                        {dentro.map(riga)}
                        {dentro.length === 0 && <li className="px-2.5 py-1 text-xs text-white/35">{testi.premiPiu}</li>}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        {sotto.map(gruppo)}
        {conversations.length === 0 && <p className="px-2.5 text-sm text-white/35">{testi.vuoto}</p>}
        {conversations.length > 0 && visibili.length === 0 && (
          <p className="px-2.5 text-sm text-white/35">{testi.nessunRisultato}</p>
        )}
      </nav>
      <SidebarFooter
        status={status}
        model={model}
        streamingConversationId={streamingConversationId}
        onUnload={onUnload}
        unloading={unloading}
        onOpenSettings={onOpenSettings}
        proveFatte={proveFatte}
        onProve={onProve}
      />
    </aside>
  )
}
