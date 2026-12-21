// «Keep» on the open sheet: from then on every change is saved by itself, a moment after the last one.
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../language'
import type { OpenSheet } from './sheetStore'

/** How long the hands must rest before the changes are sent. */
const PAUSE_MS = 700

/**
 * Keeps the sheet in the collection and saves what is written in it.
 *
 * @param sheet - the sheet as opened; one from the collection is already kept
 * @param grid - its cells now
 * @returns whether it is kept, what went wrong, and what keeps it
 */
export function useKeptSheet(sheet: OpenSheet, grid: string[][]) {
  const words = useLanguage().testi.kept
  const [id, setId] = useState(sheet.keptId ?? null)
  const [problem, setProblem] = useState('')
  // The cells the computer already has: anything else is still to send.
  const saved = useRef(sheet.grid)
  const latest = useRef({ id, grid })
  useEffect(() => {
    latest.current = { id, grid }
  })

  useEffect(() => {
    if (!id || saved.current === grid) return
    const timer = window.setTimeout(() => {
      window.lume.salvaTenuta(id, grid).then(
        (result) => {
          if (result.ok) saved.current = grid
          setProblem(result.ok ? '' : words.notSaved)
        },
        () => setProblem(words.notSaved)
      )
    }, PAUSE_MS)
    return () => window.clearTimeout(timer)
  }, [id, grid, words])

  // Closed before the pause was over: the last change goes now.
  useEffect(
    () => () => {
      const { id: kept, grid: cells } = latest.current
      if (kept && saved.current !== cells) void window.lume.salvaTenuta(kept, cells).catch(() => undefined)
    },
    []
  )

  return {
    kept: id !== null,
    problem,
    keep: async () => {
      const name = sheet.generic ? '' : sheet.name
      const result = await window.lume
        .tieni({ kind: 'sheet', name, grid, chatId: sheet.chatId })
        .catch(() => ({ ok: false, id: undefined, errore: words.failed }))
      if (result.id) {
        saved.current = grid
        setId(result.id)
      }
      setProblem(result.ok ? '' : (result.errore ?? words.failed))
    }
  }
}
