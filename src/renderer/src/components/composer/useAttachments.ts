import { MAX_ATTACHMENTS } from '../../../../shared/attachments'
import { prepareDocument } from '../../textDocument'
import { preparePhoto } from '../../photo'
import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'

/**
 * How files picked or pasted in the composer end up in the message being written.
 *
 * @param onProblem shows why a file was refused; called with an empty string when all went well
 * @returns addPhoto, which attaches a picture, and addDocuments, which attaches those that still fit
 */
export function useAttachments(onProblem: (problem: string) => void) {
  const { allegati: labels } = useLanguage().testi
  const { onImage, documents, onDocuments } = useMessageBox()

  /**
   * Shrinks and attaches a picture, replacing the one there.
   *
   * @param file the picture
   */
  function addPhoto(file: File) {
    void preparePhoto(file, labels)
      .then((data) => {
        onProblem('')
        onImage(data)
      })
      .catch((error: unknown) => {
        onProblem(error instanceof Error ? error.message : labels.fotoIlleggibile)
      })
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

  return { addPhoto, addDocuments }
}
