import { useRef, useState, type DragEvent } from 'react'
import { MAX_ATTACHMENTS } from '../../../../shared/attachments'
import type { Attachment } from '../../../../shared/types'
import { prepareDocument } from '../../textDocument'
import { preparePhoto } from '../../photo'
import { useLanguage } from '../../language'

/**
 * A photo or documents dropped on the chat go into the message being written.
 *
 * @param documenti documents already attached
 * @param onImage attaches the photo
 * @param onDocumenti replaces the attached documents
 * @returns whether files are hovering (sopra), the last error and the four drag handlers
 */
export function useFileDrop({
  documenti,
  onImage,
  onDocumenti
}: {
  documenti: Attachment[]
  onImage: (image: string | null) => void
  onDocumenti: (documenti: Attachment[]) => void
}) {
  const { allegati } = useLanguage().testi
  const [sopra, setSopra] = useState(false)
  const [erroreFile, setErroreFile] = useState('')
  // Entering and leaving fire for every child too: counting them avoids a flickering overlay.
  const profondita = useRef(0)

  /**
   * Tells dragged files from dragged text.
   *
   * @param event the drag event
   * @returns true if files are being dragged
   */
  function haFile(event: DragEvent) {
    return [...event.dataTransfer.types].includes('Files')
  }

  /**
   * Shows the overlay.
   *
   * @param event the drag enter event
   */
  function entraFile(event: DragEvent) {
    if (!haFile(event)) return
    event.preventDefault()
    profondita.current += 1
    setSopra(true)
  }

  /**
   * Allows the drop: without preventDefault the browser would refuse it.
   *
   * @param event the drag over event
   */
  function muoviFile(event: DragEvent) {
    if (!haFile(event)) return
    event.preventDefault()
  }

  /** Hides the overlay once the pointer has really left. */
  function esciFile() {
    profondita.current = Math.max(0, profondita.current - 1)
    if (profondita.current === 0) setSopra(false)
  }

  /**
   * Attaches what was dropped: the first photo and the documents that still fit.
   *
   * @param event the drop event
   */
  async function lasciaFile(event: DragEvent) {
    event.preventDefault()
    profondita.current = 0
    setSopra(false)
    const files = [...event.dataTransfer.files]
    let fotoMessa = false
    let docs = [...documenti]
    let aggiunti = 0
    let errore = ''
    for (const file of files) {
      const foto = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name)
      if (foto) {
        if (fotoMessa) continue
        try {
          onImage(await preparePhoto(file, allegati))
          fotoMessa = true
        } catch (error) {
          errore = error instanceof Error ? error.message : allegati.fotoIlleggibile
        }
        continue
      }
      if (docs.length >= MAX_ATTACHMENTS) {
        errore = allegati.soloDue
        continue
      }
      try {
        docs = [...docs, await prepareDocument(file, allegati)]
        aggiunti += 1
      } catch (error) {
        errore = error instanceof Error ? error.message : allegati.documentoIlleggibile
      }
    }
    if (aggiunti) onDocumenti(docs)
    setErroreFile(errore)
  }

  return { sopra, erroreFile, entraFile, muoviFile, esciFile, lasciaFile }
}
