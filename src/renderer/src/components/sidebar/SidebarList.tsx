import { projectsOf } from '../../../../shared/notebooks'
import { useLanguage } from '../../language'
import { isSearching, parseChatSearch } from '../../../../shared/chatSearch'
import { listParts } from './chatList'
import { DateBlock } from './DateBlock'
import { useListView } from './listView'
import { MeaningResults } from './MeaningResults'
import { ProjectList } from './ProjectList'
import { useChatList } from './sidebarState'

/**
 * The chats of the sidebar: pinned and recent ones, with the project folders between them.
 * No props: it reads the chat list and the search kept by `Sidebar`.
 *
 * @returns the list
 */
export function SidebarList() {
  const labels = useLanguage().testi.barra
  const { conversations: all, notebooks } = useChatList()
  // The chats of a repository live in the Coding half.
  const conversations = all.filter((conversation) => !conversation.repoId)
  const view = useListView()
  const typed = parseChatSearch(view.query)
  const search = { ...typed, tag: typed.tag || view.tag }
  const { visible, top, below } = listParts(conversations, projectsOf(notebooks), search)

  return (
    <nav className="flex-1 space-y-4 overflow-y-auto px-2 pb-3" aria-label={labels.elenco}>
      {top.map((group) => (
        <DateBlock key={group.id} group={group} />
      ))}
      {!isSearching(search) && <ProjectList visible={visible} />}
      {below.map((group) => (
        <DateBlock key={group.id} group={group} />
      ))}
      {search.words && <MeaningResults search={search} shown={visible.map((conversation) => conversation.id)} />}
      {conversations.length === 0 && <p className="px-2.5 text-sm text-white/70">{labels.vuoto}</p>}
      {conversations.length > 0 && visible.length === 0 && (
        <p className="px-2.5 text-sm text-white/70">{labels.nessunRisultato}</p>
      )}
    </nav>
  )
}
