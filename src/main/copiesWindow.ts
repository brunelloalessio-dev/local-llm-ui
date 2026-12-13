// The copies kept on this computer: listed and put back only from the window.
// ! Not in `operations.ts`: a restore replaces every chat.
import { ipcMain } from 'electron'
import { replyInProgress } from './chat'
import { publish } from './eventStream'
import { computerTexts, languageMayHaveChanged } from './language'
import { importArchive } from './store'
import { localCopies, readLocalCopy } from './storage/updateCopy'

ipcMain.handle('copies:list', () => localCopies())

ipcMain.handle('copies:restore', (_event, name: unknown) => {
  if (replyInProgress()) return { ok: false, errore: computerTexts().errors.waitThenRetry }
  const raw = readLocalCopy(name)
  if (raw === null) return { ok: false, errore: computerTexts().errors.notABackup }
  const result = importArchive(raw)
  languageMayHaveChanged()
  if (result.ok) publish({ type: 'cambiato' })
  return result
})
