import { externalService } from '../../../../shared/modelLocation'
import type { Notebook } from '../../../../shared/types'
import { useSheetData } from '../../app/sheetState'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { AddNotes } from './AddNotes'
import { useAddProjectDocuments } from './useAddProjectDocuments'
import { ProjectDocumentRow } from './ProjectDocumentRow'
import { ProjectDocumentSearch } from './ProjectDocumentSearch'
import { ProjectPhotoButton } from './ProjectPhotoButton'
import { showReview } from '../review/reviewStore'
import { refreshProjectDocuments, showProjectDocuments, useProjectDocuments } from './projectDocsStore'

/**
 * The sheet with the fixed documents of a project: the list, and in the window the button that adds
 * files and the ones that remove them. On other devices the list, and
 * the button that photographs a sheet.
 *
 * @param props.project the project
 * @returns the sheet
 */
export function ProjectDocumentsSheet({ project }: { project: Notebook }) {
  const texts = useLanguage().testi.projectDocuments
  const { settings } = useSheetData()
  const documents = useProjectDocuments(project.id)[project.id] ?? []
  const { busy, notes, summary, progress, add } = useAddProjectDocuments(project.id)
  const picker = window.lume.projectDocs
  // ! The search is offered only with a model that stays here: the sheet says so when it does not.
  const online = externalService(settings, project.model || settings.defaultModel) !== null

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
                onPlace={
                  picker
                    ? (place) =>
                        void picker
                          .setPlace(project.id, document.id, place)
                          .finally(() => void refreshProjectDocuments())
                    : undefined
                }
                onReview={
                  window.lume.bookReview && document.chapters
                    ? () => {
                        showProjectDocuments(null)
                        showReview({ projectId: project.id, name: document.name })
                      }
                    : undefined
                }
              />
            ))}
          </ul>
        ) : (
          <p className="text-white/70">{texts.empty}</p>
        )}
        {picker && documents.length > 0 && <ProjectDocumentSearch projectId={project.id} />}
        <AddNotes notes={notes} summary={summary} />
        {picker ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => add(false)}
              className="btn btn-outline press disabled:opacity-40"
            >
              {busy && !progress ? texts.adding : texts.add}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => add(true)}
              className="btn btn-outline press disabled:opacity-40"
            >
              {busy && progress
                ? texts.readingFolder(Math.min(progress[0] + 1, progress[1]), progress[1])
                : texts.addFolder}
            </button>
          </div>
        ) : (
          <>
            <ProjectPhotoButton projectId={project.id} />
            <p className="text-xs text-white/70">{texts.addFromComputer}</p>
          </>
        )}
        {online && <p className="text-xs text-amber-100/80">{texts.onlineModel}</p>}
        <p className="text-xs text-white/70">{texts.notInCopies}</p>
      </div>
    </Sheet>
  )
}
