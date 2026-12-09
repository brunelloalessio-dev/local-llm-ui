import type { Testi } from '../../../../shared/lingue/index'
import type { PersistedState } from '../../../../shared/types'
import { missingChatsMessage } from './missingChats'

type DataLabels = Testi['impostazioni']['dati']

/** Where the copy's success and failure sentences are shown. */
type BackupNotice = {
  setDone: (value: string) => void
  setError: (value: string) => void
}

/**
 * Saves a copy of all the chats to a file. A save dialog closed by the user says nothing.
 *
 * @param labels - texts of the data tab
 * @param notice - where the result is shown; both sentences are cleared first
 */
export async function downloadBackup(labels: DataLabels, notice: BackupNotice): Promise<void> {
  notice.setError('')
  notice.setDone('')
  try {
    const file = await window.lume.leggiArchivio()
    const result = await window.lume.salvaFile('lume-archivio', JSON.stringify(file, null, 2))
    if (result.canceled) return
    notice.setDone(result.path ? labels.salvata : labels.pronta)
  } catch (error) {
    notice.setError(error instanceof Error ? error.message : labels.nonCopia)
  }
}

/**
 * Restores a copy after asking for confirmation, then says which chats did not come back.
 * Cancelling the question leaves the chats as they are.
 *
 * @param file - the JSON file picked by the user
 * @param labels - texts of the data tab
 * @param retentionDays - how many days chats are kept, for the message about old ones
 * @param onImported - receives the state the copy became
 * @param notice - where the result is shown; both sentences are cleared first
 */
export async function restoreBackup(
  file: File,
  labels: DataLabels,
  retentionDays: number,
  onImported: (state: PersistedState) => void,
  notice: BackupNotice
): Promise<void> {
  notice.setError('')
  notice.setDone('')
  let parsed: unknown
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    notice.setError(labels.illeggibile)
    return
  }
  if (!window.confirm(labels.conferma)) return
  try {
    const result = await window.lume.importaArchivio(parsed)
    if (!result.ok) {
      notice.setError(result.errore || labels.nonRimessa)
      return
    }
    const missing = missingChatsMessage(result.scartate || 0, result.scadute || 0, retentionDays, labels)
    if (missing) window.alert(missing)
    onImported(result.state)
  } catch (error) {
    notice.setError(error instanceof Error ? error.message : labels.nonRimessa)
  }
}
