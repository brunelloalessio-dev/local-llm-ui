import { FolderPlus } from 'lucide-react'
import { projectsOf } from '../../../../shared/notebooks'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { ProjectFolder } from './ProjectFolder'
import { useChatList, useSidebarCommands } from './sidebarState'
import { MAX_PROJECTS } from '../../../../shared/limits'
import { Hint } from '../common/Hint'
import { SortableList } from '../common/SortableList'
import { useProjectDocuments } from './projectDocsStore'

/**
 * The «Projects» heading with the button for a new one, and the folders.
 *
 * @param props.visible all chats in the order of the list
 * @returns the block
 */
export function ProjectList({ visible }: { visible: Conversation[] }) {
  const labels = useLanguage().testi.barra
  const projects = projectsOf(useChatList().notebooks)
  const { onProject, onOrder } = useSidebarCommands()
  // The one place that keeps the document lists fresh; the folders only read them.
  useProjectDocuments(projects.length)
  return (
    <div>
      <div className="flex items-center justify-between pb-1 pl-2.5 pr-1">
        <span className="text-micro font-medium uppercase tracking-wide text-white/70">{labels.progetti}</span>
        <Hint text={projects.length >= MAX_PROJECTS ? labels.troppiProgetti(MAX_PROJECTS) : labels.nuovoProgetto}>
          <button
            type="button"
            onClick={() => onProject('')}
            // Past the maximum the new one would be lost silently.
            disabled={projects.length >= MAX_PROJECTS}
            aria-label={labels.nuovoProgetto}

            className="grid h-9 w-9 place-items-center rounded-md text-white hover:bg-white/10 disabled:opacity-30 md:h-6 md:w-6"
          >
            <FolderPlus size={15} strokeWidth={1.75} />
          </button>
        </Hint>
      </div>
      {projects.length === 0 && <p className="px-2.5 text-xs leading-5 text-white/70">{labels.cosEUnProgetto}</p>}
      <ul className="space-y-0.5">
        <SortableList ids={projects.map((project) => project.id)} onOrder={(ids) => onOrder('projects', ids)}>
          {(ids) =>
            ids.map((id) => {
              const project = projects.find((one) => one.id === id)
              const inside = visible.filter((conversation) => conversation.quadernoId === id && !conversation.fissata)
              return project && <ProjectFolder key={id} project={project} inside={inside} />
            })
          }
        </SortableList>
      </ul>
    </div>
  )
}
