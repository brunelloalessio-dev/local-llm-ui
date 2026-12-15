import { useState } from 'react'
import { externalService } from '../../../../shared/modelLocation'
import type { Notebook } from '../../../../shared/types'
import { useSheetData } from '../../app/sheetState'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { ProjectDocumentRow } from './ProjectDocumentRow'
import { ProjectDocumentSearch } from './ProjectDocumentSearch'
import { refreshProjectDocuments, useProjectDocuments } from './projectDocsStore'

/**
 * The sheet with the fixed documents of a project: the list, and in the window the button that adds
 * files and the ones that remove them. On other devices the list only, with a line saying where they are added.
 *
 * @param props.project the project
 * @returns the sheet
 */
export function ProjectDocumentsSheet({ project }: { project: Notebook }) {
  const texts = useLanguage().testi.projectDocuments
  const { settings } = useSheetData()
  const documents = useProjectDocuments(project.id)[project.id] ?? []
  const [busy, setBusy] = useState(false)
  const [notes, setNotes] = useState<string[]>([])
  const picker = window.lume.projectDocs
  // ! The search is offered only with a model that stays here: the sheet says so when it does not.
  const online = externalService(settings, project.model || settings.defaultModel) !== null

  /** Opens the file dialog, then shows what was cut or left out. */
  function add() {
    if (!picker) return
    setBusy(true)
    setNotes([])
    void picker
      .add(project.id)
      .then((result) => setNotes(result.notes))
      .catch(() => undefined)
      .finally(() => {
        setBusy(false)
        void refreshProjectDocuments()
      })
  }

  /**
   * Removes one document, then reads the list again.
   *
   * @param id - the document
   */
  function remove(id: string) {
    void picker
      ?.remove(project.id, id)
      .catch(() => undefined)
      .finally(() => void refreshProjectDocuments())
  }

  return (
    <Sheet title={texts.title(project.nome)} subtitle={texts.subtitle}>
      <div className="space-y-3 text-sm">
        {documents.length ? (
          <ul className="divide-y divide-white/10">
            {documents.map((document) => (
              <ProjectDocumentRow
                key={document.id}
                document={document}
                onRemove={picker ? () => remove(document.id) : undefined}
              />
            ))}
          </ul>
        ) : (
          <p className="text-white/70">{texts.empty}</p>
        )}
        {picker && documents.length > 0 && <ProjectDocumentSearch projectId={project.id} />}
        {notes.length > 0 && (
          <ul className="space-y-1 text-xs text-amber-100/80">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
        {picker ? (
          <button type="button" disabled={busy} onClick={add} className="btn btn-outline press disabled:opacity-40">
            {busy ? texts.adding : texts.add}
          </button>
        ) : (
          <p className="text-xs text-white/70">{texts.addFromComputer}</p>
        )}
        {online && <p className="text-xs text-amber-100/80">{texts.onlineModel}</p>}
        <p className="text-xs text-white/70">{texts.notInCopies}</p>
      </div>
    </Sheet>
  )
}
