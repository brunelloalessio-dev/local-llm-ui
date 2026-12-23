import { tagsInUse } from '../../../../shared/chatTag'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { useListView } from './listView'
import { useChatList, useTagName } from './sidebarState'
import { TAG_DOT } from './tagStyles'

/**
 * A row of dots under the search, one for each colour the chats have (proposal A of 23/12/2026): a click shows only the
 * chats of that colour, another shows them all. The name of the one picked is beside them. No props.
 *
 * @returns the dots, or nothing while no chat has a colour
 */
export function TagFilter() {
  const labels = useLanguage().testi.barra
  const { conversations } = useChatList()
  const { tag: picked, setTag } = useListView()
  const tagName = useTagName()
  // The chats of a repository live in the Coding half.
  const tags = tagsInUse(conversations.filter((chat) => !chat.repoId))
  if (!tags.length) return null
  return (
    <div role="group" aria-label={labels.filtraColore} className="mt-1 flex items-center">
      {tags.map((tag) => (
        <Hint key={tag} text={tagName(tag)}>
          <button
            type="button"
            aria-label={tagName(tag)}
            aria-pressed={picked === tag}
            onClick={() => setTag(picked === tag ? '' : tag)}
            className={`btn-icon shrink-0 ${picked === tag ? 'bg-white/10' : ''}`}
          >
            <span className={`h-3 w-3 rounded-full ${TAG_DOT[tag]} ${picked === tag ? 'ring-2 ring-white' : ''}`} />
          </button>
        </Hint>
      ))}
      {picked && <span className="ml-1.5 min-w-0 truncate text-sm">{tagName(picked)}</span>}
    </div>
  )
}
