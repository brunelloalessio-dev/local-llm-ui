import { useEffect, useMemo, useState } from 'react'
import { dossierOf, type DossierData } from '../../../../shared/dossier'
import { timelineOf } from '../../../../shared/timeline'
import type { Notebook } from '../../../../shared/types'
import { useSheetData } from '../../app/sheetState'
import { useProjectDocuments } from '../sidebar/projectDocsStore'
import { useDocumentReading } from './useDocumentReading'

/**
 * The dossier of a project, put together from what the computer knows of its documents and from the chats.
 *
 * ! On another device only the names of the documents arrive, as in their list: the rest stays in the window.
 *
 * @param project - the project
 * @returns the page, its row of months, the reading going on, why it stopped, and `read` and `stop`
 */
export function useDossier(project: Notebook) {
  const { state } = useSheetData()
  const names = useProjectDocuments(project.id)[project.id]
  const api = window.lume.dossier
  const [data, setData] = useState<DossierData | null>(null)
  const [now] = useState(() => new Date())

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

  const [dossier, timeline] = useMemo(() => {
    const chats = state.conversations.filter((chat) => chat.quadernoId === project.id && !chat.repoId)
    const known = data ?? {
      documents: (names ?? []).map(({ name, addedAt }) => ({ name, addedAt })),
      deadlines: []
    }
    const page = dossierOf(known, chats, now)
    return [page, timelineOf({ days: page.days, documents: known.documents, chats }, now)]
  }, [data, names, now, project.id, state.conversations])

  const reading = useDocumentReading(
    dossier.unread.map((name) => ({ projectId: project.id, name })),
    ({ documents, deadlines }) => setData({ documents, deadlines })
  )
  return { dossier, timeline, now, ...reading }
}
