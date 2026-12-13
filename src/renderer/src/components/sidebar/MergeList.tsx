import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronLeft } from 'lucide-react'
import { canJoin } from '../../../../shared/mergeChats'
import { MERGE_LIST_MAX } from '../../../../shared/limits'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { computerLine } from '../chat/computerLine'
import { MENU_ITEM } from './menuStyles'
import { useChatList, useRowCommands } from './sidebarState'

/**
 * The recent chats that can be added to this one. It takes the place of the chat's menu.
 *
 * @param props.conversation the chat that stays
 * @param props.back returns to the chat's menu
 * @returns the lines of the menu
 */
export function MergeList({ conversation, back }: { conversation: Conversation; back: () => void }) {
  const { testi } = useLanguage()
  const { conversations, answeringId } = useChatList()
  const { onMerge } = useRowCommands()
  const others = conversations
    .filter((other) => other.id !== answeringId && canJoin(conversation, other))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MERGE_LIST_MAX)
  return (
    <>
      <DropdownMenu.Item
        className={`${MENU_ITEM} text-white/50`}
        onSelect={(event) => {
          event.preventDefault()
          back()
        }}
      >
        <ChevronLeft size={14} />
        {testi.chat.menuBack}
      </DropdownMenu.Item>
      <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
      <DropdownMenu.Label className="max-w-64 px-3 py-1.5 text-xs text-white/50">
        {others.length ? testi.barra.unisciNota : testi.barra.unisciNiente}
      </DropdownMenu.Label>
      {others.map((other) => (
        <DropdownMenu.Item key={other.id} className={MENU_ITEM} onSelect={() => onMerge(conversation.id, other.id)}>
          <span className="max-w-56 truncate">{computerLine(other.title, testi.chat)}</span>
        </DropdownMenu.Item>
      ))}
    </>
  )
}
