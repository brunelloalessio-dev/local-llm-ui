import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Folder, FolderInput, MoreHorizontal, Pencil, Pin, Trash2 } from 'lucide-react'
import { baseNotebook, projectsOf } from '../../../../shared/notebooks'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useListView } from './listView'
import { DOTS_BUTTON, MENU, MENU_ITEM } from './menuStyles'
import { TagRow } from './TagRow'
import { useChatList, useRowCommands } from './sidebarState'

/**
 * The three dots of a chat: pin, rename, move to a project, delete.
 *
 * @param props.conversation the chat it acts on
 * @returns the button and its menu
 */
export function ChatMenu({ conversation }: { conversation: Conversation }) {
  const labels = useLanguage().testi.barra
  const { conversations, notebooks } = useChatList()
  const { onPin, onMove, onDelete } = useRowCommands()
  const { setRenaming, setFolderOpen } = useListView()
  const pinnedCount = conversations.filter((other) => other.fissata).length
  const base = baseNotebook(notebooks)
  const projects = projectsOf(notebooks)
  // A chat whose project is gone counts as outside the folders.
  const folder = projects.some((project) => project.id === conversation.quadernoId) ? conversation.quadernoId : base.id
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button type="button" aria-label={labels.azioni} className={`mr-1 ${DOTS_BUTTON}`}>
          <MoreHorizontal size={16} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className={`${MENU} max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto`}
        >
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
          {/* Entries in a row and not a submenu: on a phone a submenu closes before you can touch it. */}
          {projects.length > 0 && (
            <>
              <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
              <DropdownMenu.Label className="px-2.5 py-1 text-micro uppercase tracking-wide text-white/50">
                {labels.sposta}
              </DropdownMenu.Label>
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
                  {labels.fuori}
                </DropdownMenu.Item>
              )}
              <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
            </>
          )}
          <DropdownMenu.Item className={`${MENU_ITEM} text-red-300`} onSelect={() => onDelete(conversation.id)}>
            <Trash2 size={14} />
            {labels.elimina}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
