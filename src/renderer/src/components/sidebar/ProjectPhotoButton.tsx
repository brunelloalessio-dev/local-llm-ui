import { useRef, useState } from 'react'
import { PAPER_PHOTO_SIDE } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { preparePhoto } from '../../photo'
import { refreshProjectDocuments } from './projectDocsStore'

/**
 * On the phone, the button that photographs a sheet of paper (or takes its photos from the library, one per page)
 * and adds its text to the documents of a project, with a line saying how it went.
 *
 * @param props.projectId the project
 * @returns the button and the line
 */
export function ProjectPhotoButton({ projectId }: { projectId: string }) {
  const { projectDocuments: texts, allegati } = useLanguage().testi
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState('')

  /**
   * Shrinks the photos, sends them and says what became of them.
   *
   * @param files - the photos, in page order
   */
  async function send(files: File[]) {
    setBusy(true)
    setOutcome('')
    try {
      const photos: string[] = []
      // One at a time: a phone has little memory for full-size pictures.
      for (const file of files) photos.push(await preparePhoto(file, allegati, PAPER_PHOTO_SIDE))
      const result = await window.lume.aggiungiFotoDocumento(projectId, photos)
      setOutcome(result.ok && result.name ? texts.photoAdded(result.name) : (result.errore ?? texts.photoFailed))
    } catch {
      setOutcome(texts.photoFailed)
    } finally {
      setBusy(false)
      void refreshProjectDocuments()
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        multiple
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          // Cleared so that choosing the same photo again fires the change.
          event.target.value = ''
          if (files.length) void send(files)
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="btn btn-outline press disabled:opacity-40"
      >
        {busy ? texts.photoReading : texts.photo}
      </button>
      <p role="status" className="text-xs text-white">
        {outcome}
      </p>
    </div>
  )
}
