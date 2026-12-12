import { useCallback, useEffect, useState } from 'react'
import { applyNoteChange, type NoteChange } from '../../../../shared/noteCleanup'
import { baseNotebook } from '../../../../shared/notebooks'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { NoteChangeList } from './NoteChangeList'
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
  const frame = useReadyFrame()
  const claimTidy = frame.overlays.claimTidy
  const [changes, setChanges] = useState<NoteChange[] | null>(null)
  const [waiting, setWaiting] = useState(false)
  const [message, setMessage] = useState('')
  const notebook = baseNotebook(form.quaderni)

  /** Asks the model and shows what it suggests. The computer remembers that this month was offered. */
  const ask = useCallback(async () => {
    setWaiting(true)
    setMessage('')
    setChanges(null)
    try {
      const result = await window.lume.propostePulizia()
      if (result.ok) setChanges(result.changes)
      else setMessage(result.errore)
    } finally {
      setWaiting(false)
      void window.lume
        .getState()
        .then(frame.mergeSnapshot)
        .catch(() => undefined)
    }
  }, [frame.mergeSnapshot])

  // The monthly notice opens this tab and asks once. The wait lets a second drawing of the sheet
  // (development) cancel the first before the model is called.
  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (!claimTidy()) return
      void ask()
    }, 0)
    return () => window.clearTimeout(handle)
  }, [ask, claimTidy])

  if (!notebook) return null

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
        className="text-xs text-white/70 underline decoration-white/20 underline-offset-2 hover:text-white disabled:opacity-50"
      >
        {waiting ? t.pulisciAttesa : t.pulisci}
      </button>
      <p className="mt-1 text-xs leading-5 text-white/50">{t.pulisciNota}</p>
      {message && <p className="text-xs text-red-300">{message}</p>}
      {changes?.length === 0 && <p className="text-xs text-white/70">{t.pulisciNiente}</p>}
      {changes && changes.length > 0 && <NoteChangeList changes={changes} onDecide={decide} />}
    </div>
  )
}
