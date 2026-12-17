import { useEffect, useState } from 'react'
import { refreshProjectDocuments } from './projectDocsStore'

/**
 * Adds documents to a project from the window: files or a whole folder. Keeps what the sheet shows while it
 * works (the progress of a folder) and afterwards (the notes about what was cut or left out).
 *
 * @param projectId the project
 * @returns `add(folder)` to open the dialog, and the state to show
 */
export function useAddProjectDocuments(projectId: string) {
  const [busy, setBusy] = useState(false)
  const [notes, setNotes] = useState<string[]>([])
  const [summary, setSummary] = useState<string | undefined>()
  const [progress, setProgress] = useState<[number, number] | null>(null)
  const picker = window.lume.projectDocs

  useEffect(() => picker?.onProgress((done, total) => setProgress([done, total])), [picker])

  /**
   * Opens the file or the folder dialog, then shows what was cut or left out.
   *
   * @param folder - true to pick a folder, false to pick files
   */
  function add(folder: boolean) {
    if (!picker) return
    setBusy(true)
    setNotes([])
    setSummary(undefined)
    setProgress(null)
    void (
      folder ? picker.addFolder(projectId) : picker.add(projectId).then((result) => ({ ...result, summary: undefined }))
    )
      .then((result) => {
        setNotes(result.notes)
        setSummary(result.summary)
      })
      .catch(() => undefined)
      .finally(() => {
        setBusy(false)
        void refreshProjectDocuments()
      })
  }

  return { busy, notes, summary, progress, add }
}
