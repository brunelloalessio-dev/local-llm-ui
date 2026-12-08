import { useRef, useState, type DragEvent } from 'react'
import { MAX_DOCUMENTI } from '../../../../shared/allegati'
import type { Documento } from '../../../../shared/types'
import { preparaDocumento } from '../../documento'
import { preparaFoto } from '../../foto'
import { useLingua } from '../../lingua'

/** A photo or documents dropped on the chat go into the message being written. */
export function useFileDrop({
  documenti,
  onImage,
  onDocumenti
}: {
  documenti: Documento[]
  onImage: (image: string | null) => void
  onDocumenti: (documenti: Documento[]) => void
}) {
  const { allegati } = useLingua().testi
  const [sopra, setSopra] = useState(false)
  const [erroreFile, setErroreFile] = useState('')
  const profondita = useRef(0)

  function haFile(event: DragEvent) {
    return [...event.dataTransfer.types].includes('Files')
  }

  function entraFile(event: DragEvent) {
    if (!haFile(event)) return
    event.preventDefault()
    profondita.current += 1
    setSopra(true)
  }

  function muoviFile(event: DragEvent) {
    if (!haFile(event)) return
    event.preventDefault()
  }

  function esciFile() {
    profondita.current = Math.max(0, profondita.current - 1)
    if (profondita.current === 0) setSopra(false)
  }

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
          onImage(await preparaFoto(file, allegati))
          fotoMessa = true
        } catch (error) {
          errore = error instanceof Error ? error.message : allegati.fotoIlleggibile
        }
        continue
      }
      if (docs.length >= MAX_DOCUMENTI) {
        errore = allegati.soloDue
        continue
      }
      try {
        docs = [...docs, await preparaDocumento(file, allegati)]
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
