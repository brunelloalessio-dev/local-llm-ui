import { MAX_ATTACHMENTS, MAX_PHOTOS } from '../../../../shared/attachments'
import { prepareDocument } from '../../textDocument'
import { preparePhoto } from '../../photo'
import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'

/**
 * How files picked or pasted in the composer end up in the message being written.
 *
 * @param onProblem shows why a file was refused; called with an empty string when all went well
 * @returns addPhotos, which attaches pictures up to the limit, and addDocuments, which attaches those that still fit
 */
export function useAttachments(onProblem: (problem: string) => void) {
  const { allegati: labels } = useLanguage().testi
  const { images, onImages, documents, onDocuments } = useMessageBox()

  /**
   * Shrinks and attaches pictures after the ones already there, up to `MAX_PHOTOS`.
   *
   * @param files the pictures
   */
  async function addPhotos(files: File[]) {
    const next = [...images]
    let problem = ''
    for (const file of files) {
      if (next.length >= MAX_PHOTOS) {
        problem = labels.unaFoto
        break
      }
      try {
        next.push(await preparePhoto(file, labels))
      } catch (error) {
        problem = error instanceof Error ? error.message : labels.fotoIlleggibile
      }
    }
    onProblem(problem)
    if (next.length !== images.length) onImages(next)
  }

  /**
   * Reads and attaches documents, up to the limit.
   *
   * @param files the chosen files
   */
  async function addDocuments(files: File[]) {
    const next = [...documents]
    let problem = ''
    for (const picked of files) {
      if (next.length >= MAX_ATTACHMENTS) {
        problem = labels.soloDue
        break
      }
      try {
        next.push(await prepareDocument(picked, labels))
      } catch (error) {
        problem = error instanceof Error ? error.message : labels.documentoIlleggibile
      }
    }
    onProblem(problem)
    if (next.length !== documents.length) onDocuments(next)
  }

  return { addPhotos, addDocuments }
}
