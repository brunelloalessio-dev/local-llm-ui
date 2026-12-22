import { useLanguage } from '../../language'
import type { Group } from './chatList'
import { baseNotebook } from '../../../../shared/notebooks'
import { ChatRow } from './ChatRow'
import { useChatDrop } from './chatDrag'
import { SortableList } from '../common/SortableList'
import { useChatList, useRowCommands, useSidebarCommands } from './sidebarState'

/**
 * A date heading with its chats; the pinned ones can be put in order.
 *
 * Chats dropped on it leave their project.
 *
 * @param props.group heading key and chats under it
 * @returns the block
 */
export function DateBlock({ group }: { group: Group }) {
  const labels = useLanguage().testi.barra
  const { notebooks, conversations } = useChatList()
  const { onMove } = useRowCommands()
  const { onOrder } = useSidebarCommands()
  // Dropping a chat here takes it out of its project, back to the plain list.
  const { over, handlers } = useChatDrop((id) => {
    const base = baseNotebook(notebooks).id
    if (conversations.find((chat) => chat.id === id)?.quadernoId !== base) onMove(id, base)
  })
  return (
    <div {...handlers} className={over ? 'rounded-lg bg-white/10' : undefined}>
      <div className="px-2.5 pb-1 text-micro font-medium uppercase tracking-wide text-white/70">
        {labels.gruppi[group.id]}
      </div>
      <ul className="space-y-0.5">
        {group.id === 'fissate' ? (
          <SortableList ids={group.items.map((chat) => chat.id)} onOrder={(ids) => onOrder('pinned', ids)}>
            {(ids) =>
              ids.map((id) => {
                const pinned = group.items.find((chat) => chat.id === id)
                return pinned && <ChatRow key={id} conversation={pinned} />
              })
            }
          </SortableList>
        ) : (
          group.items.map((conversation) => <ChatRow key={conversation.id} conversation={conversation} />)
        )}
      </ul>
    </div>
  )
}
