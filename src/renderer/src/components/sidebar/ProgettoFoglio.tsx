import { useState } from 'react'
import type { Quaderno } from '../../../../shared/types'
import { Foglio } from '../common/Foglio'

/** The fields of a project that this sheet edits. */
export type DatiProgetto = Pick<Quaderno, 'nome' | 'nota' | 'consegna' | 'fonti'>

/**
 * The sheet with the instructions of a project.
 *
 * @param props.progetto project being edited; null to create a new one
 * @param props.onSave receives the trimmed fields
 * @param props.onDelete deletes the project, after confirmation
 * @param props.onClose closes the sheet
 * @returns the sheet with its form
 */
export function ProgettoFoglio({
  progetto,
  onSave,
  onDelete,
  onClose
}: {
  progetto: Quaderno | null
  onSave: (dati: DatiProgetto) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [nome, setNome] = useState(progetto?.nome || '')
  const [consegna, setConsegna] = useState(progetto?.consegna || '')
  const [nota, setNota] = useState(progetto?.nota || '')
  const [fonti, setFonti] = useState(progetto?.fonti || '')
  const [fileErrore, setFileErrore] = useState('')

  /** Asks for confirmation, saying what is lost, then deletes the project. */
  function elimina() {
    const domanda = `Eliminare il progetto «${progetto?.nome}»? Le chat restano, fuori dalla cartella. Istruzioni e cose da ricordare si perdono.`
    if (window.confirm(domanda)) onDelete()
  }

  return (
    <Foglio
      titolo={progetto ? 'Istruzioni del progetto' : 'Nuovo progetto'}
      sotto="Valgono per tutte le chat della cartella."
      onClose={onClose}
    >
      <form
        className="space-y-3 text-sm"
        onSubmit={(event) => {
          event.preventDefault()
          if (nome.trim()) onSave({ nome: nome.trim(), consegna: consegna.trim(), nota: nota.trim(), fonti: fonti.trim() })
        }}
      >
        <label className="block">
          <span className="mb-1 block text-xs text-white/50">Nome</span>
          <input
            autoFocus={!progetto}
            required
            value={nome}
            maxLength={40}
            placeholder="Per esempio: Casa"
            onChange={(event) => setNome(event.target.value)}
            className="field"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-white/50">Istruzioni</span>
          <textarea
            value={consegna}
            maxLength={8000}
            rows={6}
            placeholder="Di che cosa si tratta e come rispondere. Per esempio: è la ristrutturazione del bagno, rispondi breve e con i prezzi in euro."
            onChange={(event) => setConsegna(event.target.value)}
            className="field min-h-28 resize-y"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-white/50">Cose da ricordare</span>
          <textarea
            value={nota}
            maxLength={20000}
            rows={4}
            placeholder="Fatti, misure, nomi, scadenze."
            onChange={(event) => setNota(event.target.value)}
            className="field min-h-24 resize-y"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-white/50">Siti da leggere per il digest</span>
          <textarea
            value={fonti}
            maxLength={2000}
            rows={2}
            placeholder="Un sito o un feed per riga."
            onChange={(event) => setFonti(event.target.value)}
            className="field resize-y"
          />
        </label>
        {progetto && (
          <button
            type="button"
            onClick={() => {
              setFileErrore('')
              void window.lume.apriQuaderno(progetto.id).then((esito) => {
                if (!esito.ok) setFileErrore(esito.errore || 'Il file non si apre.')
              })
            }}
            className="text-xs text-white/65 underline decoration-white/20 underline-offset-2 hover:text-white"
          >
            Apri le cose da ricordare come file
          </button>
        )}
        {fileErrore && <p className="text-xs text-red-300">{fileErrore}</p>}
        <div className="flex items-center justify-between gap-3 pt-1">
          {progetto ? (
            <button type="button" onClick={elimina} className="text-xs text-red-300 hover:text-red-200">
              Elimina progetto
            </button>
          ) : (
            <span />
          )}
          <button type="submit" disabled={!nome.trim()} className="tono press rounded-full px-4 py-2 text-sm font-medium disabled:opacity-40">
            {progetto ? 'Salva' : 'Crea'}
          </button>
        </div>
      </form>
    </Foglio>
  )
}
