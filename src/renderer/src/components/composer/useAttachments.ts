import { whileReading } from './attachmentReading'
import { asksSummary } from '../../audioText'
import { prepareDocument, ScannedPdfError } from '../../textDocument'
import { scannedPdfPhotos } from '../../scannedPdf'
import { preparePhoto } from '../../photo'
import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'
import { MAX_ATTACHMENTS, MAX_PHOTOS } from '../../../../shared/limits'
import { groupRecordings, isRecording } from '../../../../shared/voiceNotes'

/**
 * How files picked or pasted in the composer end up in the message being written.
 *
 * @param onProblem shows why a file was refused; called with an empty string when all went well
 * @returns addPhotos, which attaches pictures up to the limit, and addDocuments, which attaches those that still fit
 */
export function useAttachments(onProblem: (problem: string) => void) {
  const { allegati: labels } = useLanguage().testi
  const { images, onImages, documents, onDocuments, draft, onDraft } = useMessageBox()

  /**
   * Shrinks and attaches pictures after the ones already there, up to `MAX_PHOTOS`.
   *
   * @param files the pictures
   * @param side longest side to keep, when small writing must stay readable
   */
  async function addPhotos(files: File[], side?: number) {
    const next = [...images]
    let problem = ''
    for (const file of files) {
      if (next.length >= MAX_PHOTOS) {
        problem = labels.unaFoto
        break
      }
      try {
        next.push(await preparePhoto(file, labels, side))
      } catch (error) {
        problem = error instanceof Error ? error.message : labels.fotoIlleggibile
      }
    }
    onProblem(problem)
    if (next.length !== images.length) onImages(next)
  }

  /**
   * Reads and attaches documents, up to the limit. Recordings picked together become one.
   *
   * @param files the chosen files
   * @param savedPath the meeting file already written, so the message points at it
   */
  async function addDocuments(files: File[], savedPath = '') {
    const next = [...documents]
    let photos = [...images]
    let problem = ''
    for (const group of groupRecordings(files)) {
      const [picked] = group
      if (next.length >= MAX_ATTACHMENTS) {
        problem = labels.soloQuattro
        break
      }
      try {
        const document = await prepareDocument(group, labels)
        // A meeting already has its one file: the path points at it, and nothing is copied again.
        next.push(savedPath && isRecording(picked) ? { ...document, originalPath: savedPath } : document)
      } catch (error) {
        try {
          if (!(error instanceof ScannedPdfError)) throw error
          // A scan has no text: its pages go in as photos.
          photos = [...photos, ...(await scannedPdfPhotos(picked, photos.length, labels))]
          problem = labels.pdfScansione
        } catch (inner) {
          problem = inner instanceof Error ? inner.message : labels.documentoIlleggibile
        }
      }
    }
    onProblem(problem)
    // A recording alone in an empty message: the usual request is already there, ready to be changed.
    if (!draft.trim() && next.length > documents.length && asksSummary(files)) onDraft(labels.riassumiAudio)
    if (photos.length !== images.length) onImages(photos)
    if (next.length !== documents.length) onDocuments(next)
  }

  return {
    addPhotos: (files: File[], side?: number) => whileReading(() => addPhotos(files, side)),
    addDocuments: (files: File[], savedPath?: string) => whileReading(() => addDocuments(files, savedPath))
  }
}
