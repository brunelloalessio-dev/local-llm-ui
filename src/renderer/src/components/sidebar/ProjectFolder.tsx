import { ChevronDown, ChevronRight, Folder, FolderOpen, Plus } from 'lucide-react'
import type { Conversation, Notebook } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { ChatRow } from './ChatRow'
import { useChatDrop } from './chatDrag'
import { useListView } from './listView'
import { ProjectMenu } from './ProjectMenu'
import { ProjectRename } from './ProjectRename'
import { useChatList, useRowCommands, useSidebarCommands } from './sidebarState'
import { Grip } from '../common/Grip'
import { Hint } from '../common/Hint'
import { SortableRow } from '../common/SortableRow'
import { modelLabel } from '../composer/modelNames'
import { ProjectDocumentsRow } from './ProjectDocumentsRow'

/**
 * A project folder: its name, instructions, new chat button and, when open, its chats. A chat dragged
 * onto it moves in, and its grip moves the folder among the others; its menu renames it and deletes it with its chats, after a confirmation.
 *
 * @param props.project the project
 * @param props.inside its chats that are not pinned on top
 * @returns the list item
 */
export function ProjectFolder({ project, inside }: { project: Notebook; inside: Conversation[] }) {
  const labels = useLanguage().testi.barra
  const { answeringId } = useChatList()
  const { onNewIn } = useSidebarCommands()
  const { onMove } = useRowCommands()
  const { isOpen, setFolderOpen, renaming } = useListView()
  const { over, handlers } = useChatDrop((id) => {
    setFolderOpen(project.id, true)
    onMove(id, project.id)
  })
  const open = isOpen(project.id)
  const writing = inside.some((conversation) => conversation.id === answeringId)

  if (renaming?.id === project.id) return <ProjectRename project={project} />

  return (
    <SortableRow rowId={project.id} {...handlers}>
      <div
        className={`group flex items-center rounded-lg text-white ${over ? 'bg-white/10 ring-1 ring-cream/40' : 'hover:bg-white/[0.06]'}`}
      >
        <Grip name={project.nome} />
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setFolderOpen(project.id, !open)}
          className="press flex min-w-0 flex-1 items-center gap-1.5 px-2 py-3 text-left text-base md:py-1.5 md:text-sm"
        >
          {open ? (
            <ChevronDown size={14} className="shrink-0 text-white" />
          ) : (
            <ChevronRight size={14} className="shrink-0 text-white" />
          )}
          {open ? (
            <FolderOpen size={15} strokeWidth={1.75} className="shrink-0" />
          ) : (
            <Folder size={15} strokeWidth={1.75} className="shrink-0" />
          )}
          <span className="truncate">{project.nome}</span>
          {project.model && (
            <span className="ml-auto shrink-0 pl-1 text-xs text-white/70">
              {modelLabel(project.model, [project.model])}
            </span>
          )}
          {!open && writing && (
            <span
              className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white"
              aria-label={labels.inGenerazione}
            />
          )}
        </button>
        <ProjectMenu project={project} />
        <Hint text={labels.nuovaChatQui}>
          <button
            type="button"
            onClick={() => {
              setFolderOpen(project.id, true)
              onNewIn(project.id)
            }}
            aria-label={labels.nuovaChatIn(project.nome)}

            className="mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-md text-white hover:bg-white/10 md:h-6 md:w-6"
          >
            <Plus size={16} strokeWidth={1.75} />
          </button>
        </Hint>
      </div>
      {open && (
        <ul className="space-y-0.5 pl-5">
          {inside.map((conversation) => (
            <ChatRow key={conversation.id} conversation={conversation} />
          ))}
          {inside.length === 0 && <li className="px-2.5 py-1 text-xs text-white/70">{labels.premiPiu}</li>}
          <ProjectDocumentsRow projectId={project.id} />
        </ul>
      )}
    </SortableRow>
  )
}
