import { useState } from 'react'
import { applyNoteChange, type NoteChange } from '../../../../shared/noteCleanup'
import { baseNotebook } from '../../../../shared/notebooks'
import { useLanguage } from '../../language'
import { useSettingsForm } from './settingsState'

/**
 * The button that asks the model to tidy the note, and the changes it suggests: each one is
 * accepted or refused. An accepted change edits the note in the form, saved as usual.
 * No props.
 *
 * @returns the button and the list of suggestions
 */
export function MemoryCleanup() {
  const { form, editNotebook } = useSettingsForm()
  const t = useLanguage().testi.impostazioni.memoria
  const [changes, setChanges] = useState<NoteChange[] | null>(null)
  const [waiting, setWaiting] = useState(false)
  const [message, setMessage] = useState('')
  const notebook = baseNotebook(form.quaderni)
  if (!notebook) return null

  /** Asks the model and shows what it suggests. */
  async function ask() {
    setWaiting(true)
    setMessage('')
    setChanges(null)
    try {
      const result = await window.lume.propostePulizia()
      if (result.ok) setChanges(result.changes)
      else setMessage(result.errore)
    } finally {
      setWaiting(false)
    }
  }

  /** Drops one suggestion, applying it first when accepted. */
  function decide(change: NoteChange, accept: boolean) {
    if (accept) {
      const next = applyNoteChange(notebook.nota, change)
      if (next === null) setMessage(t.nonPiuQui)
      else editNotebook({ nota: next })
    }
    setChanges((all) => (all ? all.filter((item) => item !== change) : all))
  }

  return (
    <div className="px-1">
      <button
        type="button"
        disabled={waiting}
        onClick={() => void ask()}
        className="text-xs text-white/65 underline decoration-white/20 underline-offset-2 hover:text-white disabled:opacity-50"
      >
        {waiting ? t.pulisciAttesa : t.pulisci}
      </button>
      <p className="mt-1 text-xs leading-5 text-white/45">{t.pulisciNota}</p>
      {message && <p className="text-xs text-red-300">{message}</p>}
      {changes?.length === 0 && <p className="text-xs text-white/65">{t.pulisciNiente}</p>}
      <ul className="mt-2 space-y-2">
        {changes?.map((change, index) => (
          <li
            key={`${index}-${change.remove.join('|')}`}
            className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5"
          >
            <p className="text-xs text-white/45">{change.write ? t.unisci : t.togli}</p>
            {change.write && <p className="text-sm text-white/80">{change.write}</p>}
            <ul className="mt-1 space-y-0.5 text-xs text-white/50 line-through">
              {change.remove.map((line, at) => (
                <li key={`${at}-${line}`}>{line}</li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => decide(change, true)}
                className="tono rounded-full px-3 py-1 text-xs font-medium"
              >
                {t.accetta}
              </button>
              <button
                type="button"
                onClick={() => decide(change, false)}
                className="rounded-full px-3 py-1 text-xs text-white/60 hover:bg-white/10"
              >
                {t.rifiuta}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
