import { useLanguage } from '../../language'
import type { Group } from './chatList'
import { baseNotebook } from '../../../../shared/notebooks'
import { ChatRow } from './ChatRow'
import { useChatDrop } from './chatDrag'
import { useChatList, useRowCommands } from './sidebarState'

/**
 * A date heading with its chats.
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
  // Dropping a chat here takes it out of its project, back to the plain list.
  const { over, handlers } = useChatDrop((id) => {
    const base = baseNotebook(notebooks).id
    if (conversations.find((chat) => chat.id === id)?.quadernoId !== base) onMove(id, base)
  })
  return (
    <div {...handlers} className={over ? 'rounded-lg bg-white/10' : undefined}>
      <div className="px-2.5 pb-1 text-micro font-medium uppercase tracking-wide text-white/50">
        {labels.gruppi[group.id]}
      </div>
      <ul className="space-y-0.5">
        {group.items.map((conversation) => (
          <ChatRow key={conversation.id} conversation={conversation} />
        ))}
      </ul>
    </div>
  )
}
