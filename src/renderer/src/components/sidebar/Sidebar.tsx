import { BookMarked, Clock, Plus, Search, X } from 'lucide-react'
import { projectsOf } from '../../../../shared/notebooks'
import { usePrompts } from '../prompts/promptsState'
import { CommandPalette, OPEN_PALETTE_EVENT } from '../palette/CommandPalette'
import { Mark } from '../common/Mark'
import { useLanguage } from '../../language'
import { SidebarFooter } from './SidebarFooter'
import { FiocaName } from '../common/FiocaName'
import { listParts } from './chatList'
import { DateBlock } from './DateBlock'
import { ListViewContext, useListViewState } from './listView'
import { ProjectList } from './ProjectList'
import { useChatList, useSidebarCommands } from './sidebarState'

/**
 * The left column: new chat, automations, search, project folders and chats by date.
 * With no props: it reads the slices of `sidebarState`.
 *
 * @returns the sidebar
 */
export function Sidebar() {
  const { lingua: language, testi: all } = useLanguage()
  const labels = all.barra
  const { conversations, notebooks } = useChatList()
  const { onNew, onAutomations, onClose } = useSidebarCommands()
  const { onManage: onPrompts } = usePrompts()
  const view = useListViewState()
  const needle = view.query.trim().toLocaleLowerCase('it')
  const { visible, top, below } = listParts(conversations, projectsOf(notebooks), needle)

  return (
    <ListViewContext.Provider value={view}>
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
          <button
            type="button"
            onClick={onPrompts}
            className="press mt-1 flex w-full items-center gap-2 rounded-2xl px-3 py-3 text-left text-base text-white/80 hover:bg-white/10 md:rounded-xl md:px-2.5 md:py-2 md:text-sm"
          >
            <BookMarked size={16} strokeWidth={1.75} />
            {all.prompts.title}
          </button>
          {/* On the phone the field opens the quick jump, which finds chats and commands alike. */}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}
            className="mt-2 flex w-full items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-left text-base text-white/35 md:hidden"
          >
            <Search size={14} className="shrink-0" aria-hidden="true" />
            {labels.cercaOComando}
          </button>
          <label className="mt-2 hidden items-center gap-2 md:flex rounded-xl bg-white/[0.04] px-3 py-2 md:rounded-lg md:py-1.5">
            <Search size={14} className="shrink-0 text-white/35" />
            <input
              value={view.query}
              onChange={(event) => view.setQuery(event.target.value)}
              placeholder={labels.cerca}
              aria-label={labels.cercaDove}
              className="w-full bg-transparent text-base text-white outline-none placeholder:text-white/35 md:text-sm"
            />
          </label>
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-2 pb-3" aria-label={labels.elenco}>
          {top.map((group) => (
            <DateBlock key={group.id} group={group} />
          ))}
          {!needle && <ProjectList visible={visible} />}
          {below.map((group) => (
            <DateBlock key={group.id} group={group} />
          ))}
          {conversations.length === 0 && <p className="px-2.5 text-sm text-white/35">{labels.vuoto}</p>}
          {conversations.length > 0 && visible.length === 0 && (
            <p className="px-2.5 text-sm text-white/35">{labels.nessunRisultato}</p>
          )}
        </nav>
        <SidebarFooter />
        <CommandPalette />
      </aside>
    </ListViewContext.Provider>
  )
}
