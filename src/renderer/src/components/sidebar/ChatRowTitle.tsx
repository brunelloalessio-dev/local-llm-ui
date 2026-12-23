import { Ghost, Pin } from 'lucide-react'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { computerLine } from '../chat/computerLine'
import { DraftMark } from './DraftMark'
import { useTagName } from './sidebarState'
import { TAG_DOT } from './tagStyles'

/**
 * The title of a chat of the list with its marks: the colour, the pin, the ghost of a temporary one, a draft.
 *
 * @param props.conversation the chat
 * @returns the line
 */
export function ChatRowTitle({ conversation }: { conversation: Conversation }) {
  const { chat } = useLanguage().testi
  const tagName = useTagName()
  return (
    <span className="flex w-full min-w-0 items-center gap-1.5">
      {conversation.tag && (
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${TAG_DOT[conversation.tag]}`}
          role="img"
          aria-label={tagName(conversation.tag)}
        />
      )}
      {conversation.fissata && <Pin size={12} className="shrink-0 text-cream" aria-hidden />}
      {conversation.temporary && <Ghost size={12} className="shrink-0 text-ghost" aria-hidden />}
      <span className="truncate">{computerLine(conversation.title, chat)}</span>
      <DraftMark chatId={conversation.id} />
    </span>
  )
}
