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
import { FiocaName } from '../common/FiocaName'
import { excerpt, type DateGroup, dateGroupOf, FOLDERS_KEY, rememberedFolders } from './chatList'

// Classes shared by the menus: one entry, the box, and the three-dots button (on touch screens always visible).
const MENU_ITEM =
  'flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none data-[disabled]:cursor-default data-[disabled]:text-white/30 data-[highlighted]:bg-white/10'
const MENU = 'z-20 w-48 rounded-xl border border-white/10 bg-[#1a1a1a] p-1 text-sm shadow-xl'
const DOTS_BUTTON =
  'rounded-md p-1 text-white/45 opacity-100 hover:bg-white/10 hover:text-white focus:opacity-100 md:opacity-0 md:group-hover:opacity-100 data-[state=open]:opacity-100'

/**
 * The left column: new chat, automations, search, project folders and chats by date.
 *
 * @param props.notebooks all notebooks: the base one and the projects
 * @param props.onNewIn starts a chat inside a project
 * @param props.onProject opens the instructions of a project; an empty id creates one
 * @param props.onMove moves a chat to another notebook
 * @param props.conversations all chats
 * @param props.activeId chat on screen
 * @param props.status state of the model server
 * @param props.model model in use
 * @param props.streamingConversationId chat that is being answered, if any
 * @param props.onNew starts a chat
 * @param props.onSelect opens a chat, optionally on the searched words
 * @param props.onRename changes a title
 * @param props.onDelete deletes a chat
 * @param props.onPin pins or unpins a chat
 * @param props.onAutomations opens the automations; absent to hide the entry
 * @param props.onUnload frees the memory used by the model
 * @param props.unloading true while freeing it
 * @param props.onOpenSettings opens Settings
 * @param props.triesDone how many first steps are done
 * @param props.onFirstTries opens the first steps
 * @param props.onClose closes the drawer on a phone
 * @returns the sidebar
 */
export function Sidebar({
  notebooks,
  onNewIn,
  onProject,
  onMove,
  conversations,
  activeId,
  status,
  model,
  streamingConversationId,
  onNew,
  onSelect,
  onRename,
  onDelete,
  onPin,
  onAutomations,
  onUnload,
  unloading,
  onOpenSettings,
  triesDone,
  onFirstTries,
  onClose
}: {
  notebooks: Notebook[]
  onNewIn: (progettoId: string) => void
  /** Opens the instructions of a project; without an id it creates one. */
  onProject: (id: string) => void
  onMove: (conversationId: string, quadernoId: string) => void
  conversations: Conversation[]
  activeId: string | null
  status: OllamaStatus | null
  model: string
  streamingConversationId: string | null
  onNew: () => void
  onSelect: (id: string, search?: string) => void
  onRename: (id: string, title: string) => void
  onDelete: (id: string) => void
  onPin: (id: string, pinned: boolean) => void
  onAutomations?: () => void
  onUnload: () => void
  unloading: boolean
  onOpenSettings: () => void
  triesDone: number
  onFirstTries: () => void
  onClose: () => void
}) {
  const { lingua: language, testi: all } = useLanguage()
  const labels = all.barra
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const needle = query.trim().toLocaleLowerCase('it')
  const visible = (
    needle
      ? conversations.filter(
          (conversation) =>
            conversation.title.toLocaleLowerCase('it').includes(needle) || Boolean(excerpt(conversation, needle))
        )
      : conversations
  )
    // Pinned chats first, then the most recently changed.
    .slice()
    .sort((a, b) => {
      const pinnedA = a.fissata ? 1 : 0
      const pinnedB = b.fissata ? 1 : 0
      if (pinnedA !== pinnedB) return pinnedB - pinnedA
      return b.updatedAt - a.updatedAt
    })
  const pinnedCount = conversations.filter((conversation) => conversation.fissata).length

  const base = baseNotebook(notebooks)
  const projects = projectsOf(notebooks)
  /** Whether a chat sits in a project folder that still exists. @param conversation chat to check */
  const inFolder = (conversation: Conversation) => projects.some((project) => project.id === conversation.quadernoId)

  // While searching, folders disappear: all results are in a single list.
  const groups: { id: DateGroup; items: Conversation[] }[] = []
  for (const conversation of visible) {
    if (!needle && !conversation.fissata && inFolder(conversation)) continue
    const id = conversation.fissata ? 'fissate' : dateGroupOf(conversation.updatedAt)
    const current = groups.find((group) => group.id === id)
    if (current) current.items.push(conversation)
    else groups.push({ id, items: [conversation] })
  }
  const top = needle ? [] : groups.filter((group) => group.id === 'fissate')
  const below = needle ? groups : groups.filter((group) => group.id !== 'fissate')

  const [openFolders, setOpenFolders] = useState(rememberedFolders)
  const activeFolder = conversations.find((conversation) => conversation.id === activeId)?.quadernoId
  // Never touched: open if you are inside it, or if it is empty and you need to see how to start.
  const isOpen = (id: string) =>
    openFolders[id] ?? (id === activeFolder || !conversations.some((conversation) => conversation.quadernoId === id))
  /**
   * Opens or closes a project folder and remembers it on this device.
   *
   * @param id project id
   * @param open whether it is open
   */
  function setFolderOpen(id: string, open: boolean) {
    const next = { ...openFolders, [id]: open }
    setOpenFolders(next)
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(next))
  }

  /**
   * One chat of the list, with its menu; while renaming, a text field instead.
   *
   * @param conversation chat to show
   * @returns the list item
   */
  function chatRow(conversation: Conversation) {
    const active = conversation.id === activeId
    const snippet =
      needle && !conversation.title.toLocaleLowerCase('it').includes(needle) ? excerpt(conversation, needle) : ''
    const folder = inFolder(conversation) ? conversation.quadernoId : base.id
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
              aria-label={labels.nuovoTitolo}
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
              onClick={() => onSelect(conversation.id, snippet ? query.trim() : '')}
              onDoubleClick={() => {
                setEditing(conversation.id)
                setDraft(conversation.title)
              }}
              className="press flex min-w-0 flex-1 flex-col items-start px-3 py-3 text-left text-base md:px-2.5 md:py-2 md:text-sm"
              aria-label={conversation.fissata ? labels.fissata(conversation.title) : undefined}
            >
              <span className="flex w-full min-w-0 items-center gap-1.5">
                {conversation.fissata && <Pin size={12} className="shrink-0 text-[#f4efe6]" aria-hidden />}
                <span className="truncate">{conversation.title}</span>
              </span>
              {snippet && <span className="mt-0.5 w-full truncate text-xs text-white/40">{snippet}</span>}
            </button>
            {streamingConversationId === conversation.id && (
              <span
                className="mr-1 h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white"
                aria-label={labels.inGenerazione}
              />
            )}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button type="button" aria-label={labels.azioni} className={`mr-1 ${DOTS_BUTTON}`}>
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
                    className={MENU_ITEM}
                    disabled={!conversation.fissata && pinnedCount >= 2}
                    onSelect={() => onPin(conversation.id, !conversation.fissata)}
                  >
                    <Pin size={14} />
                    {conversation.fissata ? labels.togli : pinnedCount >= 2 ? labels.giaDue : labels.fissa}
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    className={MENU_ITEM}
                    onSelect={() => {
                      setDraft(conversation.title)
                      setEditing(conversation.id)
                    }}
                  >
                    <Pencil size={14} />
                    {labels.rinomina}
                  </DropdownMenu.Item>
                  {/* Entries in a row and not a submenu: on a phone a submenu closes before you can touch it. */}
                  {projects.length > 0 && (
                    <>
                      <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
                      <DropdownMenu.Label className="px-2.5 py-1 text-[11px] uppercase tracking-wide text-white/40">
                        {labels.sposta}
                      </DropdownMenu.Label>
                      {projects
                        .filter((project) => project.id !== folder)
                        .map((project) => (
                          <DropdownMenu.Item
                            key={project.id}
                            className={MENU_ITEM}
                            onSelect={() => {
                              setFolderOpen(project.id, true)
                              onMove(conversation.id, project.id)
                            }}
                          >
                            <Folder size={14} className="shrink-0" />
                            <span className="truncate">{project.nome}</span>
                          </DropdownMenu.Item>
                        ))}
                      {folder !== base.id && (
                        <DropdownMenu.Item className={MENU_ITEM} onSelect={() => onMove(conversation.id, base.id)}>
                          <FolderInput size={14} />
                          {labels.fuori}
                        </DropdownMenu.Item>
                      )}
                      <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
                    </>
                  )}
                  <DropdownMenu.Item className={`${MENU_ITEM} text-red-300`} onSelect={() => onDelete(conversation.id)}>
                    <Trash2 size={14} />
                    {labels.elimina}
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
  const dateBlock = (group: { id: DateGroup; items: Conversation[] }) => (
    <div key={group.id}>
      <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wide text-white/50">
        {labels.gruppi[group.id]}
      </div>
      <ul className="space-y-0.5">{group.items.map(chatRow)}</ul>
    </div>
  )

  return (
    <aside
      lang={language}
      className="flex h-full w-full shrink-0 flex-col border-r border-white/[0.06] bg-[#0c0c0c] pt-[env(safe-area-inset-top)] md:w-[268px]"
    >
      <div className="app-drag hidden h-[52px] shrink-0 md:block" />
      <div className="flex items-center justify-between px-4 pb-2 pt-3 md:hidden">
        <div className="flex items-center gap-2">
          <Mark size={22} />
          <FiocaName className="text-lg font-semibold tracking-tight" />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={labels.chiudi}
          className="grid h-11 w-11 place-items-center rounded-full text-white/80 hover:bg-white/10"
        >
          <X size={20} />
        </button>
      </div>
      <div className="px-3 pb-2">
        <div className="mb-2 hidden items-center gap-2 px-2 md:flex">
          <Mark size={18} />
          <FiocaName className="text-[15px] font-semibold tracking-tight" />
        </div>
        <button
          type="button"
          onClick={onNew}
          className="press flex w-full items-center gap-2 rounded-2xl px-3 py-3 text-left text-base text-white/90 hover:bg-white/10 md:rounded-xl md:px-2.5 md:py-2 md:text-sm"
        >
          <Plus size={16} strokeWidth={1.75} />
          {labels.nuovaChat}
        </button>
        {onAutomations && (
          <button
            type="button"
            onClick={onAutomations}
            className="press mt-1 flex w-full items-center gap-2 rounded-2xl px-3 py-3 text-left text-base text-white/80 hover:bg-white/10 md:rounded-xl md:px-2.5 md:py-2 md:text-sm"
          >
            <Clock size={16} strokeWidth={1.75} />
            {labels.automazioni}
          </button>
        )}
        <label className="mt-2 flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 md:rounded-lg md:py-1.5">
          <Search size={14} className="shrink-0 text-white/35" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={labels.cerca}
            aria-label={labels.cercaDove}
            className="w-full bg-transparent text-base text-white outline-none placeholder:text-white/35 md:text-sm"
          />
        </label>
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto px-2 pb-3" aria-label={labels.elenco}>
        {top.map(dateBlock)}
        {!needle && (
          <div>
            <div className="flex items-center justify-between pb-1 pl-2.5 pr-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-white/50">{labels.progetti}</span>
              <button
                type="button"
                onClick={() => onProject('')}
                // Past the maximum the new one would be lost silently.
                disabled={projects.length >= MAX_PROJECTS}
                aria-label={labels.nuovoProgetto}
                title={projects.length >= MAX_PROJECTS ? labels.troppiProgetti(MAX_PROJECTS) : labels.nuovoProgetto}
                className="grid h-9 w-9 place-items-center rounded-md text-white/55 hover:bg-white/10 hover:text-white disabled:opacity-30 md:h-6 md:w-6"
              >
                <FolderPlus size={15} strokeWidth={1.75} />
              </button>
            </div>
            {projects.length === 0 && <p className="px-2.5 text-xs leading-5 text-white/35">{labels.cosEUnProgetto}</p>}
            <ul className="space-y-0.5">
              {projects.map((project) => {
                const open = isOpen(project.id)
                const inside = visible.filter(
                  (conversation) => conversation.quadernoId === project.id && !conversation.fissata
                )
                const writing = inside.some((conversation) => conversation.id === streamingConversationId)
                return (
                  <li key={project.id}>
                    <div className="group flex items-center rounded-lg text-white/85 hover:bg-white/[0.06]">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setFolderOpen(project.id, !open)}
                        className="press flex min-w-0 flex-1 items-center gap-1.5 px-2 py-3 text-left text-base md:py-1.5 md:text-sm"
                      >
                        {open ? (
                          <ChevronDown size={14} className="shrink-0 text-white/45" />
                        ) : (
                          <ChevronRight size={14} className="shrink-0 text-white/45" />
                        )}
                        {open ? (
                          <FolderOpen size={15} strokeWidth={1.75} className="shrink-0" />
                        ) : (
                          <Folder size={15} strokeWidth={1.75} className="shrink-0" />
                        )}
                        <span className="truncate">{project.nome}</span>
                        {!open && writing && (
                          <span
                            className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white"
                            aria-label={labels.inGenerazione}
                          />
                        )}
                      </button>
                      <DropdownMenu.Root>
                        <DropdownMenu.Trigger asChild>
                          <button
                            type="button"
                            aria-label={labels.azioniProgetto(project.nome)}
                            className={DOTS_BUTTON}
                          >
                            <MoreHorizontal size={16} />
                          </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                          <DropdownMenu.Content align="end" sideOffset={4} className={MENU}>
                            <DropdownMenu.Item className={MENU_ITEM} onSelect={() => onProject(project.id)}>
                              <Pencil size={14} />
                              {labels.istruzioni}
                            </DropdownMenu.Item>
                          </DropdownMenu.Content>
                        </DropdownMenu.Portal>
                      </DropdownMenu.Root>
                      <button
                        type="button"
                        onClick={() => {
                          setFolderOpen(project.id, true)
                          onNewIn(project.id)
                        }}
                        aria-label={labels.nuovaChatIn(project.nome)}
                        title={labels.nuovaChatQui}
                        className="mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-md text-white/70 hover:bg-white/10 hover:text-white md:h-6 md:w-6"
                      >
                        <Plus size={16} strokeWidth={1.75} />
                      </button>
                    </div>
                    {open && (
                      <ul className="space-y-0.5 pl-5">
                        {inside.map(chatRow)}
                        {inside.length === 0 && (
                          <li className="px-2.5 py-1 text-xs text-white/35">{labels.premiPiu}</li>
                        )}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        {below.map(dateBlock)}
        {conversations.length === 0 && <p className="px-2.5 text-sm text-white/35">{labels.vuoto}</p>}
        {conversations.length > 0 && visible.length === 0 && (
          <p className="px-2.5 text-sm text-white/35">{labels.nessunRisultato}</p>
        )}
      </nav>
      <SidebarFooter
        status={status}
        model={model}
        streamingConversationId={streamingConversationId}
        onUnload={onUnload}
        unloading={unloading}
        onOpenSettings={onOpenSettings}
        triesDone={triesDone}
        onFirstTries={onFirstTries}
      />
    </aside>
  )
}
