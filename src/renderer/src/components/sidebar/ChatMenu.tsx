import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronRight, FolderInput, Merge, MoreHorizontal, Pencil, Pin, Trash2 } from 'lucide-react'
import { canMerge } from '../../../../shared/mergeChats'
import { projectsOf } from '../../../../shared/notebooks'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useListView } from './listView'
import { DOTS_BUTTON, MENU, MENU_ITEM } from './menuStyles'
import { MergeList } from './MergeList'
import { MoveList } from './MoveList'
import { TagRow } from './TagRow'
import { useChatList, useRowCommands } from './sidebarState'
import { Hint } from '../common/Hint'

/**
 * The three dots of a chat: pin, rename, move to a project, add another chat, delete.
 *
 * @param props.conversation the chat it acts on
 * @returns the button and its menu
 */
export function ChatMenu({ conversation }: { conversation: Conversation }) {
  const labels = useLanguage().testi.barra
  const { conversations, notebooks } = useChatList()
  const { onPin, onDelete } = useRowCommands()
  const { setRenaming } = useListView()
  const [list, setList] = useState<'move' | 'merge' | null>(null)
  const pinnedCount = conversations.filter((other) => other.fissata).length
  const projects = projectsOf(notebooks)
  return (
    <DropdownMenu.Root onOpenChange={() => setList(null)}>
      <Hint text={labels.azioni}>
        <DropdownMenu.Trigger asChild>
          <button type="button" aria-label={labels.azioni} className={`mr-1 ${DOTS_BUTTON}`}>
            <MoreHorizontal size={16} />
          </button>
        </DropdownMenu.Trigger>
      </Hint>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className={`${MENU} max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto`}
        >
          {list === 'move' ? (
            <MoveList conversation={conversation} back={() => setList(null)} />
          ) : list === 'merge' ? (
            <MergeList conversation={conversation} back={() => setList(null)} />
          ) : (
            <>
              <DropdownMenu.Item
                className={MENU_ITEM}
                disabled={!conversation.fissata && pinnedCount >= 2}
                onSelect={() => onPin(conversation.id, !conversation.fissata)}
              >
                <Pin size={14} />
                {conversation.fissata ? labels.togli : pinnedCount >= 2 ? labels.giaDue : labels.fissa}
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className={MENU_ITEM}
                onSelect={() => setRenaming({ id: conversation.id, draft: conversation.title })}
              >
                <Pencil size={14} />
                {labels.rinomina}
              </DropdownMenu.Item>
              <TagRow conversation={conversation} />
              {projects.length > 0 && (
                <DropdownMenu.Item
                  className={MENU_ITEM}
                  onSelect={(event) => {
                    // * The list takes the place of the menu: a submenu on a phone closes before you can touch it.
                    event.preventDefault()
                    setList('move')
                  }}
                >
                  <FolderInput size={14} />
                  <span className="flex-1">{labels.sposta}</span>
                  <ChevronRight size={14} />
                </DropdownMenu.Item>
              )}
              {canMerge(conversation) && (
                <DropdownMenu.Item
                  className={MENU_ITEM}
                  onSelect={(event) => {
                    event.preventDefault()
                    setList('merge')
                  }}
                >
                  <Merge size={14} />
                  <span className="flex-1">{labels.unisci}</span>
                  <ChevronRight size={14} />
                </DropdownMenu.Item>
              )}
              <DropdownMenu.Item className={`${MENU_ITEM} text-red-300`} onSelect={() => onDelete(conversation.id)}>
                <Trash2 size={14} />
                {labels.elimina}
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
