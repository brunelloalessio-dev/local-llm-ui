import { FolderPlus } from 'lucide-react'
import { projectsOf } from '../../../../shared/notebooks'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { ProjectFolder } from './ProjectFolder'
import { useChatList, useSidebarCommands } from './sidebarState'
import { MAX_PROJECTS } from '../../../../shared/limits'

/**
 * The «Projects» heading with the button for a new one, and the folders.
 *
 * @param props.visible all chats in the order of the list
 * @returns the block
 */
export function ProjectList({ visible }: { visible: Conversation[] }) {
  const labels = useLanguage().testi.barra
  const projects = projectsOf(useChatList().notebooks)
  const { onProject } = useSidebarCommands()
  return (
    <div>
      <div className="flex items-center justify-between pb-1 pl-2.5 pr-1">
        <span className="text-[11px] font-medium uppercase tracking-wide text-white/50">{labels.progetti}</span>
        <button
          type="button"
          onClick={() => onProject('')}
          // Past the maximum the new one would be lost silently.
          disabled={projects.length >= MAX_PROJECTS}
          aria-label={labels.nuovoProgetto}
          title={projects.length >= MAX_PROJECTS ? labels.troppiProgetti(MAX_PROJECTS) : labels.nuovoProgetto}
          className="grid h-9 w-9 place-items-center rounded-md text-white/55 hover:bg-white/10 hover:text-white disabled:opacity-30 md:h-6 md:w-6"
        >
          <FolderPlus size={15} strokeWidth={1.75} />
        </button>
      </div>
      {projects.length === 0 && <p className="px-2.5 text-xs leading-5 text-white/35">{labels.cosEUnProgetto}</p>}
      <ul className="space-y-0.5">
        {projects.map((project) => (
          <ProjectFolder
            key={project.id}
            project={project}
            inside={visible.filter((conversation) => conversation.quadernoId === project.id && !conversation.fissata)}
          />
        ))}
      </ul>
    </div>
  )
}
