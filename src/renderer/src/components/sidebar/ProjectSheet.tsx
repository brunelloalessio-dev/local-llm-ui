import { documentsGo } from './documentsGo'
import { useState } from 'react'
import type { Notebook } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'
import { Sheet } from '../common/Sheet'
import { usePrompts } from '../prompts/promptsState'
import { ProjectModelField } from './ProjectModelField'
import { useDocumentLists } from './projectDocsStore'

/** The fields of a project that this sheet edits. */
export type ProjectData = Pick<Notebook, 'nome' | 'nota' | 'consegna' | 'fonti' | 'procedureId' | 'model'>

/**
 * The sheet with the instructions of a project.
 *
 * @param props.project project being edited; null to create a new one
 * @param props.onDone receives the trimmed fields, or null to delete the project, after confirmation
 * @returns the sheet with its form
 */
export function ProjectSheet({
  project,
  onDone
}: {
  project: Notebook | null
  onDone: (data: ProjectData | null) => void
}) {
  const { testi } = useLanguage()
  const texts = testi.projects
  const documents = useDocumentLists()[project?.id ?? '']?.length ?? 0
  const [name, setName] = useState(project?.nome || '')
  const [instructions, setInstructions] = useState(project?.consegna || '')
  const [notes, setNotes] = useState(project?.nota || '')
  const [sources, setSources] = useState(project?.fonti || '')
  const [procedureId, setProcedureId] = useState(project?.procedureId || '')
  const [model, setModel] = useState(project?.model || '')
  const procedures = usePrompts().prompts.filter((prompt) => prompt.procedure)
  const [fileError, setFileError] = useState('')

  /** Asks for confirmation, saying what is lost, then deletes the project. */
  function confirmDelete() {
    const question =
      texts.confirmRemove(project?.nome ?? '') + documentsGo(project?.id ?? '', documents, testi.projectDocuments)
    if (window.confirm(question)) onDone(null)
  }

  return (
    <Sheet title={project ? texts.editTitle : texts.newTitle} subtitle={texts.subtitle}>
      <form
        className="space-y-3 text-sm"
        onSubmit={(event) => {
          event.preventDefault()
          if (name.trim())
            onDone({
              nome: name.trim(),
              consegna: instructions.trim(),
              nota: notes.trim(),
              fonti: sources.trim(),
              procedureId: procedures.some((item) => item.id === procedureId) ? procedureId : undefined,
              model: model || undefined
            })
        }}
      >
        <label className="block">
          <span className="mb-1 block text-xs text-white/70">{texts.name}</span>
          <input
            autoFocus={!project}
            required
            value={name}
            maxLength={40}
            placeholder={texts.namePlaceholder}
            onChange={(event) => setName(event.target.value)}
            className="field"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-white/70">{texts.instructions}</span>
          <textarea
            value={instructions}
            maxLength={8000}
            rows={6}
            placeholder={texts.instructionsPlaceholder}
            onChange={(event) => setInstructions(event.target.value)}
            className="field min-h-28 resize-y"
          />
        </label>
        <ProjectModelField value={model} onChange={setModel} />
        {procedures.length > 0 && (
          <div className="block">
            <span className="mb-1 block text-xs text-white/70">{texts.procedure}</span>
            <ChoiceNameContext.Provider value={{ label: texts.procedure, wide: true }}>
              <Select
                value={procedures.some((item) => item.id === procedureId) ? procedureId : ''}
                onChange={setProcedureId}
                options={[
                  ['', texts.procedureNone],
                  ...procedures.map((item): [string, string] => [item.id, item.nome])
                ]}
              />
            </ChoiceNameContext.Provider>
            <span className="mt-1 block text-xs text-white/70">{texts.procedureHint}</span>
          </div>
        )}
        <label className="block">
          <span className="mb-1 block text-xs text-white/70">{texts.notes}</span>
          <textarea
            value={notes}
            maxLength={20000}
            rows={4}
            placeholder={texts.notesPlaceholder}
            onChange={(event) => setNotes(event.target.value)}
            className="field min-h-24 resize-y"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-white/70">{texts.sources}</span>
          <textarea
            value={sources}
            maxLength={2000}
            rows={2}
            placeholder={texts.sourcesPlaceholder}
            onChange={(event) => setSources(event.target.value)}
            className="field resize-y"
          />
        </label>
        {project && (
          <button
            type="button"
            onClick={() => {
              setFileError('')
              void window.lume.apriQuaderno(project.id).then((result) => {
                if (!result.ok) setFileError(result.errore || texts.fileFailed)
              })
            }}
            className="min-h-9 py-1 text-sm text-white underline decoration-white/20 underline-offset-2"
          >
            {texts.openAsFile}
          </button>
        )}
        {fileError && <p className="text-xs text-red-300">{fileError}</p>}
        <div className="flex items-center justify-between gap-3 pt-1">
          {project ? (
            <button
              type="button"
              onClick={confirmDelete}
              className="min-h-9 py-1 text-sm text-red-300 hover:text-red-300"
            >
              {texts.remove}
            </button>
          ) : (
            <span />
          )}
          <button type="submit" disabled={!name.trim()} className="btn btn-solid btn-lg press disabled:opacity-40">
            {project ? texts.save : texts.create}
          </button>
        </div>
      </form>
    </Sheet>
  )
}
