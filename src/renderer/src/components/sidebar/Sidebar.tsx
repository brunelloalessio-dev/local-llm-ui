import { CommandPalette } from '../palette/CommandPalette'
import { ShortcutsDialog } from '../palette/ShortcutsDialog'
import { useLanguage } from '../../language'
import { SidebarFooter } from './SidebarFooter'
import { SidebarHead } from './SidebarHead'
import { SidebarList } from './SidebarList'
import { RepoList } from '../coding/RepoList'
import { useCodingView } from '../coding/codingState'
import { ListViewContext, useListViewState } from './listView'

/**
 * The left column: new chat, automations, search, project folders and chats by date.
 * With no props: it reads the slices of `sidebarState`.
 *
 * @returns the sidebar
 */
export function Sidebar() {
  const { lingua: language } = useLanguage()
  const view = useListViewState()
  const coding = useCodingView()

  return (
    <ListViewContext.Provider value={view}>
      <aside
        lang={language}
        className="flex h-full w-full shrink-0 flex-col border-r border-white/[0.06] bg-surface pt-[env(safe-area-inset-top)] md:w-[268px]"
      >
        <SidebarHead />
        {coding ? <RepoList /> : <SidebarList />}
        <SidebarFooter />
        <CommandPalette />
        <ShortcutsDialog />
      </aside>
    </ListViewContext.Provider>
  )
}
