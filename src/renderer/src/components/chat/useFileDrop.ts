import { useRef, useState, type DragEvent } from 'react'
import { MAX_ATTACHMENTS } from '../../../../shared/attachments'
import type { Attachment } from '../../../../shared/types'
import { prepareDocument } from '../../textDocument'
import { preparePhoto } from '../../photo'
import { useLanguage } from '../../language'

/**
 * A photo or documents dropped on the chat go into the message being written.
 *
 * @param documents documents already attached
 * @param onImage attaches the photo
 * @param onDocuments replaces the attached documents
 * @returns whether files are hovering (dragOver), the last error and the four drag handlers
 */
export function useFileDrop({
  documents,
  onImage,
  onDocuments
}: {
  documents: Attachment[]
  onImage: (image: string | null) => void
  onDocuments: (documents: Attachment[]) => void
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
   * Attaches what was dropped: the first photo and the documents that still fit.
   *
   * @param event the drop event
   */
  async function dropFile(event: DragEvent) {
    event.preventDefault()
    depth.current = 0
    setDragOver(false)
    const files = [...event.dataTransfer.files]
    let photoAdded = false
    let docs = [...documents]
    let added = 0
    let problem = ''
    for (const file of files) {
      const isPhoto = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name)
      if (isPhoto) {
        if (photoAdded) continue
        try {
          onImage(await preparePhoto(file, labels))
          photoAdded = true
        } catch (error) {
          problem = error instanceof Error ? error.message : labels.fotoIlleggibile
        }
        continue
      }
      if (docs.length >= MAX_ATTACHMENTS) {
        problem = labels.soloDue
        continue
      }
      try {
        docs = [...docs, await prepareDocument(file, labels)]
        added += 1
      } catch (error) {
        problem = error instanceof Error ? error.message : labels.documentoIlleggibile
      }
    }
    if (added) onDocuments(docs)
    setFileError(problem)
  }

  return { dragOver, fileError, enterFile, moveFile, leaveFile, dropFile }
}
