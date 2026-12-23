import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { dossierOf, type DossierData, type DossierProblem } from '../../../../shared/dossier'
import type { Notebook } from '../../../../shared/types'
import { useSheetData } from '../../app/sheetState'
import { useProjectDocuments } from '../sidebar/projectDocsStore'

/** The reading of the new documents while it goes on. */
export type DossierReading = { name: string; at: number; total: number }

/**
 * The dossier of a project, put together from what the computer knows of its documents and from the chats.
 *
 * ! On another device only the names of the documents arrive, as in their list: the rest stays in the window.
 *
 * @param project - the project
 * @returns the page, the reading going on, why it stopped, and `read` and `stop`
 */
export function useDossier(project: Notebook) {
  const { state } = useSheetData()
  const names = useProjectDocuments(project.id)[project.id]
  const api = window.lume.dossier
  const [data, setData] = useState<DossierData | null>(null)
  const [reading, setReading] = useState<DossierReading | null>(null)
  const [problem, setProblem] = useState<DossierProblem | null>(null)
  const [now] = useState(() => new Date())
  // Stopping, or closing the sheet, ends after the document being read.
  const going = useRef(false)

  useEffect(() => {
    let live = true
    void api?.read(project.id).then(
      (value) => live && setData(value),
      () => undefined
    )
    return () => {
      live = false
    }
    // Read again when the list of the documents changes.
  }, [api, project.id, names])
  useEffect(() => () => void (going.current = false), [])

  const dossier = useMemo(() => {
    const chats = state.conversations.filter((chat) => chat.quadernoId === project.id && !chat.repoId)
    const known = data ?? {
      documents: (names ?? []).map(({ name, addedAt }) => ({ name, addedAt })),
      deadlines: []
    }
    return dossierOf(known, chats, now)
  }, [data, names, now, project.id, state.conversations])

  /** Reads the new documents one after the other, until the end, a problem or «Stop». */
  const read = useCallback(async () => {
    if (!api || going.current) return
    going.current = true
    setProblem(null)
    const { unread } = dossier
    for (const [index, name] of unread.entries()) {
      if (!going.current) break
      setReading({ name, at: index + 1, total: unread.length })
      const done = await api.learn(project.id, name).catch(() => null)
      if (done) setData({ documents: done.documents, deadlines: done.deadlines })
      if (done && !done.problem) continue
      setProblem(done?.problem ?? 'model')
      // One that is gone, or that cannot be read, does not stop the others.
      if (done?.problem !== 'gone' && done?.problem !== 'unread') break
    }
    going.current = false
    setReading(null)
  }, [api, dossier, project.id])

  return { dossier, now, reading, problem, read, stop: () => void (going.current = false) }
}
