import { useRef, useState, type DragEvent } from 'react'
import type { Attachment } from '../../../../shared/types'
import { whileReading } from '../composer/attachmentReading'
import { asksSummary } from '../../audioText'
import { prepareDocument, ScannedPdfError } from '../../textDocument'
import { scannedPdfPhotos } from '../../scannedPdf'
import { preparePhoto } from '../../photo'
import { useLanguage } from '../../language'
import { MAX_ATTACHMENTS, MAX_PHOTOS } from '../../../../shared/limits'
import { groupRecordings } from '../../../../shared/voiceNotes'

/**
 * A photo or documents dropped on the chat go into the message being written.
 *
 * @param documents documents already attached
 * @param images photos already attached
 * @param onImages replaces the attached photos
 * @param onDocuments replaces the attached documents
 * @param draft the message being written
 * @param onDraft replaces the message being written
 * @returns whether files are hovering (dragOver), the last error and the four drag handlers
 */
export function useFileDrop({
  documents,
  images,
  onImages,
  onDocuments,
  draft,
  onDraft
}: {
  documents: Attachment[]
  images: string[]
  onImages: (images: string[]) => void
  onDocuments: (documents: Attachment[]) => void
  draft: string
  onDraft: (value: string) => void
}) {
  const { allegati: labels } = useLanguage().testi
  const [dragOver, setDragOver] = useState(false)
  const [fileError, setFileError] = useState('')
  // Entering and leaving fire for every child too: counting them avoids a flickering overlay.
  const depth = useRef(0)

  /**
   * Tells dragged files from dragged text.
   *
   * @param event the drag event
   * @returns true if files are being dragged
   */
  function hasFiles(event: DragEvent) {
    return [...event.dataTransfer.types].includes('Files')
  }

  /**
   * Shows the overlay.
   *
   * @param event the drag enter event
   */
  function enterFile(event: DragEvent) {
    if (!hasFiles(event)) return
    event.preventDefault()
    depth.current += 1
    setDragOver(true)
  }

  /**
   * Allows the drop: without preventDefault the browser would refuse it.
   *
   * @param event the drag over event
   */
  function moveFile(event: DragEvent) {
    if (!hasFiles(event)) return
    event.preventDefault()
  }

  /** Hides the overlay once the pointer has really left. */
  function leaveFile() {
    depth.current = Math.max(0, depth.current - 1)
    if (depth.current === 0) setDragOver(false)
  }

  /**
   * Attaches what was dropped: the photos and the documents that still fit.
   *
   * @param event the drop event
   */
  async function dropFile(event: DragEvent) {
    event.preventDefault()
    depth.current = 0
    setDragOver(false)
    const files = [...event.dataTransfer.files]
    let photos = [...images]
    let docs = [...documents]
    let added = 0
    let problem = ''
    for (const group of groupRecordings(files)) {
      const [file] = group
      const isPhoto = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name)
      if (isPhoto) {
        if (photos.length >= MAX_PHOTOS) {
          problem = labels.unaFoto
          continue
        }
        try {
          photos = [...photos, await preparePhoto(file, labels)]
        } catch (error) {
          problem = error instanceof Error ? error.message : labels.fotoIlleggibile
        }
        continue
      }
      if (docs.length >= MAX_ATTACHMENTS) {
        problem = labels.soloQuattro
        continue
      }
      try {
        docs = [...docs, await prepareDocument(group, labels)]
        added += 1
      } catch (error) {
        try {
          if (!(error instanceof ScannedPdfError)) throw error
          // A scan has no text: its pages go in as photos.
          photos = [...photos, ...(await scannedPdfPhotos(file, photos.length, labels))]
          problem = labels.pdfScansione
        } catch (inner) {
          problem = inner instanceof Error ? inner.message : labels.documentoIlleggibile
        }
      }
    }
    if (photos.length !== images.length) onImages(photos)
    if (added) onDocuments(docs)
    if (added && !draft.trim() && asksSummary(files)) onDraft(labels.riassumiAudio)
    setFileError(problem)
  }

  return {
    dragOver,
    fileError,
    enterFile,
    moveFile,
    leaveFile,
    dropFile: (event: DragEvent) => whileReading(() => dropFile(event))
  }
}
