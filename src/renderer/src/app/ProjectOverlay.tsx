import { CloseSheetContext } from '../components/common/closeSheet'
import { ProjectSheet } from '../components/sidebar/ProjectSheet'
import { useChanges, useOpenOverlays, useSheetData } from './sheetState'

/**
 * The sheet of a project over the chat, when one is open. With no props.
 *
 * @returns the sheet, or nothing
 */
export function ProjectOverlay() {
  const { projectId, setProjectId } = useOpenOverlays()
  const { settings } = useSheetData()
  const { saveProject, deleteProject } = useChanges()
  if (projectId === null) return null
  return (
    <CloseSheetContext.Provider value={() => setProjectId(null)}>
      <ProjectSheet
        key={projectId}
        project={settings.quaderni.find((notebook) => notebook.id === projectId) ?? null}
        onDone={(data) => void (data ? saveProject(projectId, data) : deleteProject(projectId))}
      />
    </CloseSheetContext.Provider>
  )
}
