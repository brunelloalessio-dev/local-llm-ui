import { DIARY_PROJECT } from '../../../../shared/diary'
import type { Testi } from '../../../../shared/lingue/index'

/**
 * What the confirmation of deleting a project says about its documents.
 *
 * @param projectId - the project
 * @param documents - how many it has
 * @param words - the texts of the documents
 * @returns the sentence to add, empty without documents. ! From another device the pages of the diary stay.
 */
export function documentsGo(projectId: string, documents: number, words: Testi['projectDocuments']): string {
  if (!documents) return ''
  return projectId === DIARY_PROJECT && !window.lume.projectDocs ? words.diaryStays : words.goWithProject(documents)
}
