import { passesFilters, type ChatSearch } from '../../../../shared/chatSearch'
import { useLanguage } from '../../language'
import { ChatRow } from './ChatRow'
import { useChatList } from './sidebarState'
import { useMeaningResults } from './useMeaningResults'

/**
 * Under the results of a search, the chats that are about the same thing without the same words.
 * Nothing shows when the computer cannot search by meaning or finds nothing more.
 *
 * @param props.search the search, with its filters
 * @param props.shown ids of the chats the search by words already shows
 * @returns the block, or nothing
 */
export function MeaningResults({ search, shown }: { search: ChatSearch; shown: string[] }) {
  const labels = useLanguage().testi.barra
  const { conversations } = useChatList()
  const ids = useMeaningResults(search.words).filter((id) => !shown.includes(id))
  const chats = ids.flatMap((id) =>
    conversations.filter((conversation) => conversation.id === id && passesFilters(search, conversation))
  )
  if (!chats.length) return null
  return (
    <div>
      <div className="px-2.5 pb-1 text-micro font-medium uppercase tracking-wide text-white/50">
        {labels.perSignificato}
      </div>
      <ul className="space-y-0.5">
        {chats.map((conversation) => (
          <ChatRow key={conversation.id} conversation={conversation} />
        ))}
      </ul>
    </div>
  )
}
