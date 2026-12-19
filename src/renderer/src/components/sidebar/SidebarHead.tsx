import { ListsButton } from '../lists/ListsButton'
import { BookMarked, Clock, Search, X } from 'lucide-react'
import { OPEN_PALETTE_EVENT } from '../palette/CommandPalette'
import { Mark } from '../common/Mark'
import { useLanguage } from '../../language'
import { usePrompts } from '../prompts/promptsState'
import { useListView } from './listView'
import { NewChatRow } from './NewChatRow'
import { SidebarModeTabs } from '../coding/SidebarModeTabs'
import { useCodingView } from '../coding/codingState'
import { useSidebarCommands } from './sidebarState'
import { Hint } from '../common/Hint'
import { WeekButton } from './WeekButton'
import { HEAD_ENTRY } from './menuStyles'

/**
 * The top of the sidebar: the name, a new chat, automations, prompts and the search.
 * On a phone the search opens the quick jump. No props: it reads the sidebar slices
 * and the list view provided by `Sidebar`.
 *
 * @returns the head
 */
export function SidebarHead() {
  const { testi: all } = useLanguage()
  const labels = all.barra
  const { onAutomations, onClose } = useSidebarCommands()
  const { onManage: onPrompts } = usePrompts()
  const view = useListView()
  const coding = useCodingView()

  return (
    <>
      <div className="app-drag hidden h-[52px] shrink-0 md:block" />
      <div className="flex items-center justify-between px-4 pb-2 pt-3 md:hidden">
        <div className="flex items-center gap-2">
          <Mark size={30} />
          <span className="text-2xl font-bold tracking-tight">Fioca</span>
        </div>
        <Hint text={labels.chiudi}>
          <button
            type="button"
            onClick={onClose}
            aria-label={labels.chiudi}
            className="grid h-11 w-11 place-items-center rounded-full text-white hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </Hint>
      </div>
      <div className="px-3 pb-2">
        <div className="mb-2 hidden items-center gap-2 px-2 md:flex">
          <Mark size={28} />
          <span className="text-xl font-bold tracking-tight">Fioca</span>
        </div>
        <SidebarModeTabs />
        {!coding && (
          <>
            <NewChatRow />
            {/* * On the phone the three are one row of icons with a small name under each. */}
            <div className="max-md:mt-2 max-md:flex max-md:gap-2">
              {onAutomations && (
                <button type="button" onClick={onAutomations} className={HEAD_ENTRY}>
                  <Clock size={16} strokeWidth={1.75} />
                  <span className="max-w-full max-md:text-center max-md:text-micro max-md:leading-3 md:truncate">
                    {labels.automazioni}
                  </span>
                </button>
              )}
              <WeekButton />
              <ListsButton />
              <button type="button" onClick={onPrompts} className={HEAD_ENTRY}>
                <BookMarked size={16} strokeWidth={1.75} />
                <span className="max-w-full max-md:text-center max-md:text-micro max-md:leading-3 md:truncate">
                  {all.prompts.title}
                </span>
              </button>
            </div>
            {/* On the phone the field opens the quick jump, which finds chats and commands alike. */}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}
              className="mt-2 flex w-full items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-left text-base text-white md:hidden"
            >
              <Search size={14} className="shrink-0" aria-hidden="true" />
              {labels.cercaOComando}
            </button>
            <label className="mt-2 hidden items-center gap-2 md:flex rounded-xl bg-white/[0.04] px-3 py-2 md:rounded-lg md:py-1.5">
              <Search size={14} className="shrink-0 text-white" />
              <input
                value={view.query}
                onChange={(event) => view.setQuery(event.target.value)}
                placeholder={labels.cerca}
                aria-label={labels.cercaDove}
                className="w-full bg-transparent text-base text-white outline-none placeholder:text-white/50 md:text-sm"
              />
            </label>
          </>
        )}
      </div>
    </>
  )
}
