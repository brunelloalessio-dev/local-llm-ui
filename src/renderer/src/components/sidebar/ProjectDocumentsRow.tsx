import { Paperclip } from 'lucide-react'
import { useLanguage } from '../../language'
import { showProjectDocuments, useDocumentLists } from './projectDocsStore'
import { useSidebarCommands } from './sidebarState'

/**
 * The «Documents · 3» row at the end of an open project folder, which opens their sheet. Nothing when
 * the project has none: they are added from the project menu.
 *
 * @param props.projectId the project
 * @returns the list item, or nothing
 */
export function ProjectDocumentsRow({ projectId }: { projectId: string }) {
  const texts = useLanguage().testi.projectDocuments
  const { onClose } = useSidebarCommands()
  const count = useDocumentLists()[projectId]?.length ?? 0
  if (!count) return null
  return (
    <li>
      <button
        type="button"
        onClick={() => {
          onClose()
          showProjectDocuments(projectId)
        }}
        className="press flex w-full items-center gap-1.5 rounded-lg px-2.5 py-3 text-left text-base text-white hover:bg-white/[0.06] md:py-1.5 md:text-sm"
      >
        <Paperclip size={14} strokeWidth={1.75} className="shrink-0" />
        <span className="truncate">{texts.row(count)}</span>
      </button>
    </li>
  )
}
