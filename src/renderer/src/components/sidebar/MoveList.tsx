import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronLeft, Folder, FolderInput } from 'lucide-react'
import { baseNotebook, projectsOf } from '../../../../shared/notebooks'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useListView } from './listView'
import { MENU_ITEM } from './menuStyles'
import { useChatList, useRowCommands } from './sidebarState'

/**
 * Where a chat can go: the other projects, or out of the folders. It takes the place of the chat's menu.
 *
 * @param props.conversation the chat to move
 * @param props.back returns to the chat's menu
 * @returns the lines of the menu
 */
export function MoveList({ conversation, back }: { conversation: Conversation; back: () => void }) {
  const { testi } = useLanguage()
  const { notebooks } = useChatList()
  const { onMove } = useRowCommands()
  const { setFolderOpen } = useListView()
  const base = baseNotebook(notebooks)
  const projects = projectsOf(notebooks)
  // A chat whose project is gone counts as outside the folders.
  const folder = projects.some((project) => project.id === conversation.quadernoId) ? conversation.quadernoId : base.id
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
      {projects
        .filter((project) => project.id !== folder)
        .map((project) => (
          <DropdownMenu.Item
            key={project.id}
            className={MENU_ITEM}
            onSelect={() => {
              setFolderOpen(project.id, true)
              onMove(conversation.id, project.id)
            }}
          >
            <Folder size={14} className="shrink-0" />
            <span className="truncate">{project.nome}</span>
          </DropdownMenu.Item>
        ))}
      {folder !== base.id && (
        <DropdownMenu.Item className={MENU_ITEM} onSelect={() => onMove(conversation.id, base.id)}>
          <FolderInput size={14} />
          {testi.barra.fuori}
        </DropdownMenu.Item>
      )}
    </>
  )
}
