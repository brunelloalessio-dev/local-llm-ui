import { useState } from 'react'
import type { Notebook } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { Select } from '../common/Select'
import { Sheet } from '../common/Sheet'
import { usePrompts } from '../prompts/promptsState'

/** The fields of a project that this sheet edits. */
export type ProjectData = Pick<Notebook, 'nome' | 'nota' | 'consegna' | 'fonti' | 'procedureId'>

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
  const texts = useLanguage().testi.projects
  const [name, setName] = useState(project?.nome || '')
  const [instructions, setInstructions] = useState(project?.consegna || '')
  const [notes, setNotes] = useState(project?.nota || '')
  const [sources, setSources] = useState(project?.fonti || '')
  const [procedureId, setProcedureId] = useState(project?.procedureId || '')
  const procedures = usePrompts().prompts.filter((prompt) => prompt.procedure)
  const [fileError, setFileError] = useState('')

  /** Asks for confirmation, saying what is lost, then deletes the project. */
  function confirmDelete() {
    if (window.confirm(texts.confirmRemove(project?.nome ?? ''))) onDone(null)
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
              procedureId: procedures.some((item) => item.id === procedureId) ? procedureId : undefined
            })
        }}
      >
        <label className="block">
          <span className="mb-1 block text-xs text-white/50">{texts.name}</span>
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
          <span className="mb-1 block text-xs text-white/50">{texts.instructions}</span>
          <textarea
            value={instructions}
            maxLength={8000}
            rows={6}
            placeholder={texts.instructionsPlaceholder}
            onChange={(event) => setInstructions(event.target.value)}
            className="field min-h-28 resize-y"
          />
        </label>
        {procedures.length > 0 && (
          <div className="block">
            <span className="mb-1 block text-xs text-white/50">{texts.procedure}</span>
            <Select
              value={procedures.some((item) => item.id === procedureId) ? procedureId : ''}
              onChange={setProcedureId}
              options={[['', texts.procedureNone], ...procedures.map((item): [string, string] => [item.id, item.nome])]}
            />
            <span className="mt-1 block text-xs text-white/40">{texts.procedureHint}</span>
          </div>
        )}
        <label className="block">
          <span className="mb-1 block text-xs text-white/50">{texts.notes}</span>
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
          <span className="mb-1 block text-xs text-white/50">{texts.sources}</span>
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
            className="text-xs text-white/65 underline decoration-white/20 underline-offset-2 hover:text-white"
          >
            {texts.openAsFile}
          </button>
        )}
        {fileError && <p className="text-xs text-red-300">{fileError}</p>}
        <div className="flex items-center justify-between gap-3 pt-1">
          {project ? (
            <button type="button" onClick={confirmDelete} className="text-xs text-red-300 hover:text-red-200">
              {texts.remove}
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={!name.trim()}
            className="tono press rounded-full px-4 py-2 text-sm font-medium disabled:opacity-40"
          >
            {project ? texts.save : texts.create}
          </button>
        </div>
      </form>
    </Sheet>
  )
}
