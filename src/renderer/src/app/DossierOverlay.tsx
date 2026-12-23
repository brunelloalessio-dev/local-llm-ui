import { CloseSheetContext } from '../components/common/closeSheet'
import { DossierSheet } from '../components/dossier/DossierSheet'
import { showDossier, useOpenDossier } from '../components/dossier/dossierStore'
import { useSheetData } from './sheetState'

/**
 * The dossier of a project over the chat, when one is open. With no props.
 *
 * @returns the sheet, or nothing (also when the project was deleted meanwhile)
 */
export function DossierOverlay() {
  const projectId = useOpenDossier()
  const { settings } = useSheetData()
  const project = settings.quaderni.find((notebook) => notebook.id === projectId)
  if (!project) return null
  return (
    <CloseSheetContext.Provider value={() => showDossier(null)}>
      <DossierSheet key={project.id} project={project} />
    </CloseSheetContext.Provider>
  )
}
