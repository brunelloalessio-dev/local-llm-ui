import { useState } from 'react'
import type { Source } from '../../../../shared/dossier'
import type { Notebook } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { PrintButton } from '../common/PrintButton'
import { Sheet } from '../common/Sheet'
import { ProjectDocumentViewer } from '../viewer/ProjectDocumentViewer'
import { CallForm } from './CallForm'
import { DossierChats } from './DossierChats'
import { DossierDays } from './DossierDays'
import { DossierDocuments } from './DossierDocuments'
import { DossierPeople } from './DossierPeople'
import { DossierRead } from './DossierRead'
import { DossierSums } from './DossierSums'
import { DossierTimeline } from './DossierTimeline'
import { DossierTop } from './DossierTop'
import { dossierPage } from './dossierPage'
import { DossierViewContext } from './dossierView'
import { useDayName } from './useDayName'
import { useDossier } from './useDossier'

/**
 * The dossier of a project: one page for a thing of the house. Opened, it asks nothing of the model.
 *
 * @param props.project the project
 * @returns the sheet
 */
export function DossierSheet({ project }: { project: Notebook }) {
  const { lingua, testi } = useLanguage()
  const words = testi.dossier
  const state = useDossier(project)
  const nameOf = useDayName()
  const [opened, setOpened] = useState<Source | null>(null)
  const { dossier, timeline, now } = state
  const [calling, setCalling] = useState(false)
  // The texts of the documents are only in the window: from the phone nothing opens.
  const here = Boolean(window.lume.dossier)
  const empty = !dossier.documents.length && !dossier.chats.length
  return (
    <DossierViewContext.Provider value={{ dossier, timeline, now, open: here ? setOpened : null }}>
      <Sheet title={words.title(project.nome)} subtitle={words.subtitle}>
        {calling && <CallForm project={project} onBack={() => setCalling(false)} />}
        <div className="space-y-4 text-sm" hidden={calling}>
          {empty && <p className="text-white/70">{words.empty}</p>}
          <DossierTop />
          {here && <DossierRead state={state} />}
          {here && <DossierTimeline />}
          <DossierDays />
          <DossierSums />
          <DossierDocuments />
          <DossierPeople />
          <DossierChats />
          {!here && <p className="text-xs text-white/70">{words.onComputer}</p>}
          <div className="flex flex-wrap gap-2">
            {!empty && (
              <PrintButton page={() => dossierPage(project.nome, dossier, { testi, language: lingua, now, nameOf })} />
            )}
            {here && (
              <button type="button" className="btn btn-outline" onClick={() => setCalling(true)}>
                {words.call.open}
              </button>
            )}
          </div>
        </div>
      </Sheet>
      {opened && (
        <ProjectDocumentViewer
          place={{ projectId: project.id, name: opened.document, page: opened.page }}
          onClose={() => setOpened(null)}
        />
      )}
    </DossierViewContext.Provider>
  )
}
