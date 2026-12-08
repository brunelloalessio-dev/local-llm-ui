import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronDown, ChevronRight, Folder, FolderOpen, MoreHorizontal, Pencil, Plus } from 'lucide-react'
import type { Conversation, Notebook } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { ChatRow } from './ChatRow'
import { useListView } from './listView'
import { DOTS_BUTTON, MENU, MENU_ITEM } from './menuStyles'
import { useChatList, useSidebarCommands } from './sidebarState'

/**
 * A project folder: its name, instructions, new chat button and, when open, its chats.
 *
 * @param props.project the project
 * @param props.inside its chats that are not pinned on top
 * @returns the list item
 */
export function ProjectFolder({ project, inside }: { project: Notebook; inside: Conversation[] }) {
  const labels = useLanguage().testi.barra
  const { answeringId } = useChatList()
  const { onProject, onNewIn } = useSidebarCommands()
  const { isOpen, setFolderOpen } = useListView()
  const open = isOpen(project.id)
  const writing = inside.some((conversation) => conversation.id === answeringId)
  return (
    <li>
      <div className="group flex items-center rounded-lg text-white/85 hover:bg-white/[0.06]">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setFolderOpen(project.id, !open)}
          className="press flex min-w-0 flex-1 items-center gap-1.5 px-2 py-3 text-left text-base md:py-1.5 md:text-sm"
        >
          {open ? (
            <ChevronDown size={14} className="shrink-0 text-white/45" />
          ) : (
            <ChevronRight size={14} className="shrink-0 text-white/45" />
          )}
          {open ? (
            <FolderOpen size={15} strokeWidth={1.75} className="shrink-0" />
          ) : (
            <Folder size={15} strokeWidth={1.75} className="shrink-0" />
          )}
          <span className="truncate">{project.nome}</span>
          {!open && writing && (
            <span
              className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white"
              aria-label={labels.inGenerazione}
            />
          )}
        </button>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button type="button" aria-label={labels.azioniProgetto(project.nome)} className={DOTS_BUTTON}>
              <MoreHorizontal size={16} />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="end" sideOffset={4} className={MENU}>
              <DropdownMenu.Item className={MENU_ITEM} onSelect={() => onProject(project.id)}>
                <Pencil size={14} />
                {labels.istruzioni}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        <button
          type="button"
          onClick={() => {
            setFolderOpen(project.id, true)
            onNewIn(project.id)
          }}
          aria-label={labels.nuovaChatIn(project.nome)}
          title={labels.nuovaChatQui}
          className="mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-md text-white/70 hover:bg-white/10 hover:text-white md:h-6 md:w-6"
        >
          <Plus size={16} strokeWidth={1.75} />
        </button>
      </div>
      {open && (
        <ul className="space-y-0.5 pl-5">
          {inside.map((conversation) => (
            <ChatRow key={conversation.id} conversation={conversation} />
          ))}
          {inside.length === 0 && <li className="px-2.5 py-1 text-xs text-white/35">{labels.premiPiu}</li>}
        </ul>
      )}
    </li>
  )
}
