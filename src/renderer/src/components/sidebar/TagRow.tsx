import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { CHAT_TAGS } from '../../../../shared/chatTag'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { TAG_DOT } from './tagStyles'
import { useRowCommands } from './sidebarState'

/**
 * The colours of a chat, as a row of dots inside its menu. Each dot is a menu entry so the keyboard reaches it;
 * picking the colour a chat already has takes it away.
 *
 * @param props.conversation the chat it acts on
 * @returns the label and the row of dots
 */
export function TagRow({ conversation }: { conversation: Conversation }) {
  const labels = useLanguage().testi.barra
  const { onTag } = useRowCommands()
  return (
    <>
      <DropdownMenu.Label className="px-2.5 py-1 text-micro uppercase tracking-wide text-white/50">
        {labels.etichetta}
      </DropdownMenu.Label>
      <div className="flex items-center gap-1 px-1.5 pb-1">
        {CHAT_TAGS.map((tag) => (
          <DropdownMenu.Item
            key={tag}
            aria-label={labels.colori[tag]}
            onSelect={() => onTag(conversation.id, conversation.tag === tag ? undefined : tag)}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg outline-none data-[highlighted]:bg-white/10"
          >
            <span
              className={`h-3.5 w-3.5 rounded-full ${TAG_DOT[tag]} ${conversation.tag === tag ? 'ring-2 ring-white' : ''}`}
            />
          </DropdownMenu.Item>
        ))}
      </div>
    </>
  )
}
