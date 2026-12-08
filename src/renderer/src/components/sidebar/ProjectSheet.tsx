import { useState } from 'react'
import type { Notebook } from '../../../../shared/types'
import { Sheet } from '../common/Sheet'

/** The fields of a project that this sheet edits. */
export type ProjectData = Pick<Notebook, 'nome' | 'nota' | 'consegna' | 'fonti'>

/**
 * The sheet with the instructions of a project.
 *
 * @param props.project project being edited; null to create a new one
 * @param props.onSave receives the trimmed fields
 * @param props.onDelete deletes the project, after confirmation
 * @param props.onClose closes the sheet
 * @returns the sheet with its form
 */
export function ProjectSheet({
  project,
  onSave,
  onDelete,
  onClose
}: {
  project: Notebook | null
  onSave: (data: ProjectData) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [name, setName] = useState(project?.nome || '')
  const [instructions, setInstructions] = useState(project?.consegna || '')
  const [notes, setNotes] = useState(project?.nota || '')
  const [sources, setSources] = useState(project?.fonti || '')
  const [fileError, setFileError] = useState('')

  /** Asks for confirmation, saying what is lost, then deletes the project. */
  function confirmDelete() {
    const question = `Eliminare il progetto «${project?.nome}»? Le chat restano, fuori dalla cartella. Istruzioni e cose da ricordare si perdono.`
    if (window.confirm(question)) onDelete()
  }

  return (
    <Sheet
      title={project ? 'Istruzioni del progetto' : 'Nuovo progetto'}
      subtitle="Valgono per tutte le chat della cartella."
      onClose={onClose}
    >
      <form
        className="space-y-3 text-sm"
        onSubmit={(event) => {
          event.preventDefault()
          if (name.trim())
            onSave({ nome: name.trim(), consegna: instructions.trim(), nota: notes.trim(), fonti: sources.trim() })
        }}
      >
        <label className="block">
          <span className="mb-1 block text-xs text-white/50">Nome</span>
          <input
            autoFocus={!project}
            required
            value={name}
            maxLength={40}
            placeholder="Per esempio: Casa"
            onChange={(event) => setName(event.target.value)}
            className="field"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-white/50">Istruzioni</span>
          <textarea
            value={instructions}
            maxLength={8000}
            rows={6}
            placeholder="Di che cosa si tratta e come rispondere. Per esempio: è la ristrutturazione del bagno, rispondi breve e con i prezzi in euro."
            onChange={(event) => setInstructions(event.target.value)}
            className="field min-h-28 resize-y"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-white/50">Cose da ricordare</span>
          <textarea
            value={notes}
            maxLength={20000}
            rows={4}
            placeholder="Fatti, misure, nomi, scadenze."
            onChange={(event) => setNotes(event.target.value)}
            className="field min-h-24 resize-y"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-white/50">Siti da leggere per il digest</span>
          <textarea
            value={sources}
            maxLength={2000}
            rows={2}
            placeholder="Un sito o un feed per riga."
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
                if (!result.ok) setFileError(result.errore || 'Il file non si apre.')
              })
            }}
            className="text-xs text-white/65 underline decoration-white/20 underline-offset-2 hover:text-white"
          >
            Apri le cose da ricordare come file
          </button>
        )}
        {fileError && <p className="text-xs text-red-300">{fileError}</p>}
        <div className="flex items-center justify-between gap-3 pt-1">
          {project ? (
            <button type="button" onClick={confirmDelete} className="text-xs text-red-300 hover:text-red-200">
              Elimina progetto
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={!name.trim()}
            className="tono press rounded-full px-4 py-2 text-sm font-medium disabled:opacity-40"
          >
            {project ? 'Salva' : 'Crea'}
          </button>
        </div>
      </form>
    </Sheet>
  )
}
