// «Keep» on the open sheet: from then on every change is saved by itself, a moment after the last one.
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../language'
import { keptSaver } from './keptSaver'
import type { OpenSheet } from './sheetStore'

/**
 * Keeps the sheet in the collection and saves what is written in it.
 *
 * @param sheet - the sheet as opened; one from the collection is already kept
 * @param grid - its cells now
 * @returns whether it is kept, or being kept, what went wrong, and what keeps it
 */
export function useKeptSheet(sheet: OpenSheet, grid: string[][]) {
  const words = useLanguage().testi.kept
  const [problem, setProblem] = useState('')
  const [unsaved, setUnsaved] = useState(false)
  const [busy, setBusy] = useState(false)
  /** What saves a sheet of the collection from now on. */
  const saverOf = (id: string, start: string[][]) =>
    keptSaver(start, (cells) => window.lume.salvaTenuta(id, cells), { onProblem: setUnsaved })
  const [saver, setSaver] = useState(() => (sheet.keptId ? saverOf(sheet.keptId, sheet.grid) : null))
  const latest = useRef(saver)

  useEffect(() => {
    latest.current = saver
    saver?.change(grid)
  }, [saver, grid])

  // Closed, or left for another app, before the pause was over: the last change goes now.
  useEffect(() => {
    const flush = () => latest.current?.flush()
    const leave = () => document.visibilityState === 'hidden' && flush()
    document.addEventListener('visibilitychange', leave)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', leave)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])

  return {
    kept: saver !== null,
    busy,
    problem: problem || (unsaved ? words.notSaved : ''),
    keep: async () => {
      setBusy(true)
      const name = sheet.generic ? '' : sheet.name
      const result = await window.lume
        .tieni({ kind: 'sheet', name, grid, chatId: sheet.chatId })
        .catch(() => ({ ok: false, id: undefined, errore: words.failed }))
      setBusy(false)
      if (result.id) {
        const kept = result.id
        setSaver(() => saverOf(kept, grid))
      }
      setProblem(result.ok ? '' : (result.errore ?? words.failed))
    }
  }
}
