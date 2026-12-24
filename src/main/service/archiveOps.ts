import type { OperationName } from '../../shared/operations'
import { shell } from 'electron'
import { boundedText } from '../../shared/validate'
import { replyInProgress } from '../chat'
import { computerTexts, languageMayHaveChanged } from '../language'
import { clearErrors, recentErrors } from '../errorLog'
import { healthReport } from '../health'
import { clearUsage, usageSummary } from '../usageStats'
import { exportArchiveForCopy, getSettings, importArchive, notebookFile, sortedConversations } from '../store'
import { currentYear, yearSummary } from '../../shared/yearSummary'
import { documentListsOf } from '../projectDocuments'
import { addProjectPhotos } from '../projectPhotos'
import { searchByMeaning } from '../semanticSearch'
import { snapshot, type Handler } from './common'

/**
 * The operations on the backup copy, the error log and the notebook files.
 *
 * @returns the handlers by operation name
 */
export function archiveOps(): Partial<Record<OperationName, Handler>> {
  return {
    leggiArchivio: () => exportArchiveForCopy(),
    leggiRegistroErrori: () => recentErrors(),
    // Only the window forgets the errors, like the numbers of the models.
    svuotaRegistroErrori: (_body, caller) => (caller.remoto ? recentErrors() : clearErrors()),
    leggiSalute: () => healthReport(),
    leggiAnno: () => yearSummary(sortedConversations(), currentYear(), getSettings().retentionDays),
    leggiUso: () => usageSummary(),
    cercaPerSignificato: (body) => searchByMeaning(body.query),
    // Names and lengths only: the texts never leave the computer this way.
    documentiProgetti: (_body, caller) =>
      documentListsOf(
        getSettings().quaderni.map((project) => project.id),
        !caller.remoto
      ),
    // ! Only the text of a photo comes in this way: no other device can make this computer read a file.
    aggiungiFotoDocumento: (body) => addProjectPhotos(boundedText(body.projectId, 80), body.photos),
    // Only the window forgets the numbers, like the restore of a copy.
    azzeraUso: (_body, caller) => (caller.remoto ? usageSummary() : clearUsage()),

    importaArchivio: (body, caller) => {
      // It replaces everything: with the home network open, only whoever is at the computer may.
      const refusal = caller.remoto
        ? computerTexts().errors.restoreOnlyComputer
        : replyInProgress()
          ? computerTexts().errors.waitThenRetry
          : ''
      const result = refusal ? { ok: false, errore: refusal } : importArchive(body)
      // A copy brings its own settings, language included.
      languageMayHaveChanged()
      return { ...result, state: snapshot(caller) }
    },

    apriQuaderno: async (body) => {
      const path = notebookFile(boundedText(body.id))
      if (!path) return { ok: false, errore: computerTexts().errors.saveThenOpen }
      const error = await shell.openPath(path)
      return error ? { ok: false, errore: computerTexts().errors.fileWontOpen } : { ok: true }
    }
  }
}
