import { useLanguage } from '../../language'
import type { Group } from './chatList'
import { ChatRow } from './ChatRow'

/**
 * A date heading with its chats.
 *
 * @param props.group heading key and chats under it
 * @returns the block
 */
export function DateBlock({ group }: { group: Group }) {
  const labels = useLanguage().testi.barra
  return (
    <div>
      <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wide text-white/50">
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
