import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronRight, Eraser, FolderInput, Merge, PanelRight, Pencil, Pin, Trash2 } from 'lucide-react'
import { canMerge } from '../../../../shared/mergeChats'
import { projectsOf } from '../../../../shared/notebooks'
import { opensBeside } from '../../../../shared/sideChat'
import type { Conversation } from '../../../../shared/types'
import { useWideScreen } from '../../app/useWideScreen'
import { useLanguage } from '../../language'
import { useListView } from './listView'
import { MENU_ITEM } from './menuStyles'
import { StudyMenu } from './StudyMenu'
import { TagRow } from './TagRow'
import { useChatList, useRowCommands } from './sidebarState'

/** The lists that take the place of the chat's menu. */
export type ChatList = 'move' | 'merge' | 'erase'

/** What else a line can open: the sheet with the names of the colours. */
type Opens = ChatList | 'names'

/**
 * The lines of a chat's menu: open beside the open one (in a wide window), pin, rename, colour, move, add a chat, delete, erase everything.
 *
 * @param props.conversation the chat it acts on
 * @param props.open shows one of the lists in place of the menu, or the names of the colours once it is closed
 * @returns the lines
 */
export function ChatMenuItems({ conversation, open }: { conversation: Conversation; open: (list: Opens) => void }) {
  const labels = useLanguage().testi.barra
  const { conversations, notebooks, activeId } = useChatList()
  const wide = useWideScreen()
  const { onPin, onDelete, onBeside } = useRowCommands()
  const { setRenaming } = useListView()
  const pinnedCount = conversations.filter((other) => other.fissata).length
  const projects = projectsOf(notebooks)
  return (
    <>
      {wide && opensBeside(conversation, activeId) && (
        <DropdownMenu.Item className={MENU_ITEM} onSelect={() => onBeside(conversation.id)}>
          <PanelRight size={14} />
          {labels.aLato}
        </DropdownMenu.Item>
      )}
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
      <StudyMenu conversation={conversation} />
      <TagRow conversation={conversation} onNames={() => open('names')} />
      {projects.length > 0 && (
        <DropdownMenu.Item
          className={MENU_ITEM}
          onSelect={(event) => {
            // * The list takes the place of the menu: a submenu on a phone closes before you can touch it.
            event.preventDefault()
            open('move')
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
            open('merge')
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
      <DropdownMenu.Item
        className={`${MENU_ITEM} text-red-300`}
        onSelect={(event) => {
          event.preventDefault()
          open('erase')
        }}
      >
        <Eraser size={14} />
        <span className="flex-1">{labels.cancellaTutto}</span>
        <ChevronRight size={14} />
      </DropdownMenu.Item>
    </>
  )
}
