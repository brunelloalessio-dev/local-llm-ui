// «Keep» on the open sheet: from then on every change is saved by itself, a moment after the last one.
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../language'
import { keptSaver } from './keptSaver'
import { placesOf } from '../../../../shared/sheetMarks'
import type { OpenSheet } from './sheetStore'
import type { Cells } from './useSheetCells'

/**
 * Keeps the sheet in the collection and saves what is written in it.
 *
 * @param sheet - the sheet as opened; one from the collection is already kept
 * @param cells - its cells and marks now
 * @returns whether it is kept, or being kept, what went wrong, and what keeps it
 */
export function useKeptSheet(sheet: OpenSheet, cells: Cells) {
  const words = useLanguage().testi.kept
  const [problem, setProblem] = useState('')
  const [unsaved, setUnsaved] = useState(false)
  const [busy, setBusy] = useState(false)
  /** What saves a sheet of the collection from now on. */
  const saverOf = (id: string, start: Cells) =>
    keptSaver(start, ({ grid, marks }) => window.lume.salvaTenuta(id, grid, placesOf(marks)), {
      onProblem: setUnsaved
    })
  const [saver, setSaver] = useState(() => (sheet.keptId ? saverOf(sheet.keptId, cells) : null))
  const latest = useRef(saver)

  useEffect(() => {
    latest.current = saver
    saver?.change(cells)
  }, [saver, cells])

  // Closed, or left for another app, before the pause was over: the last change goes now.
  useEffect(() => {
    const flush = () => void latest.current?.flush()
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
        .tieni({ kind: 'sheet', name, grid: cells.grid, doubts: placesOf(cells.marks), chatId: sheet.chatId })
        .catch(() => ({ ok: false, id: undefined, errore: words.failed }))
      setBusy(false)
      if (result.id) {
        const kept = result.id
        setSaver(() => saverOf(kept, cells))
      }
      setProblem(result.ok ? '' : (result.errore ?? words.failed))
    }
  }
}
