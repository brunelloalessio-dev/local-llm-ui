import { useEffect, useRef, useState } from 'react'
import type { DossierData, DossierProblem } from '../../../../shared/dossier'

/** The reading of the new documents while it goes on. */
type Reading = { name: string; at: number; total: number }

/**
 * Has the model read the documents never read, one after the other, only when `read` is called by its button.
 *
 * @param unread - the documents and their projects
 * @param onDone - called after each one, with what is now known of the documents of its project
 * @returns how many are left, the reading going on, why it stopped, and `read` and `stop`
 */
export function useDocumentReading(
  unread: { projectId: string; name: string }[],
  onDone: (data: DossierData, projectId: string) => void
) {
  const api = window.lume.dossier
  const [reading, setReading] = useState<Reading | null>(null)
  const [problem, setProblem] = useState<DossierProblem | null>(null)
  // Stopping, or closing the sheet, ends after the document being read.
  const going = useRef(false)
  useEffect(() => () => void (going.current = false), [])

  /** Reads them until the end, a problem or «Stop». */
  async function read() {
    if (!api || going.current) return
    going.current = true
    setProblem(null)
    for (const [index, { projectId, name }] of unread.entries()) {
      if (!going.current) break
      setReading({ name, at: index + 1, total: unread.length })
      const done = await api.learn(projectId, name).catch(() => null)
      if (done) onDone(done, projectId)
      if (done && !done.problem) continue
      setProblem(done?.problem ?? 'model')
      // One that is gone, or that cannot be read, does not stop the others.
      if (done?.problem !== 'gone' && done?.problem !== 'unread') break
    }
    going.current = false
    setReading(null)
  }

  return { left: unread.length, reading, problem, read, stop: () => void (going.current = false) }
}
