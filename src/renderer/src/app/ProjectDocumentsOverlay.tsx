import { CloseSheetContext } from '../components/common/closeSheet'
import { ProjectDocumentsSheet } from '../components/sidebar/ProjectDocumentsSheet'
import { showProjectDocuments, useOpenDocuments } from '../components/sidebar/projectDocsStore'
import { useSheetData } from './sheetState'

/**
 * The documents sheet of a project over the chat, when one is open. With no props.
 *
 * @returns the sheet, or nothing (also when the project was deleted meanwhile)
 */
export function ProjectDocumentsOverlay() {
  const projectId = useOpenDocuments()
  const { settings } = useSheetData()
  const project = settings.quaderni.find((notebook) => notebook.id === projectId)
  if (!project) return null
  return (
    <CloseSheetContext.Provider value={() => showProjectDocuments(null)}>
      <ProjectDocumentsSheet key={project.id} project={project} />
    </CloseSheetContext.Provider>
  )
}
