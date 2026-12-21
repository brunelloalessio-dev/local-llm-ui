import { useCallback, useEffect, useState } from 'react'
import { MAX_PHOTOS, WINDOW_PHOTO_SIDE } from '../../../../shared/limits'
import type { WindowList } from '../../../../shared/windowPhoto'
import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'
import { useAttachments } from './useAttachments'

/**
 * The open windows of the computer, and the picture of the one that is picked: it goes in the message as a
 * photo, and an empty message gets the start of the request.
 *
 * @param onDone called once the picture is in the message
 * @returns the list (null while it is read), what went wrong, and the actions
 */
export function useWindowPhoto(onDone: () => void) {
  const api = window.lume.windowPhoto
  const { casella, allegati } = useLanguage().testi
  const { draft, onDraft, images, fieldId = 'messaggio' } = useMessageBox()
  const [list, setList] = useState<WindowList | null>(null)
  const [problem, setProblem] = useState('')
  const { addPhotos } = useAttachments(setProblem)

  const read = useCallback(
    () =>
      void (api?.list() ?? Promise.resolve({ status: 'failed' as const }))
        .catch(() => ({ status: 'failed' as const }))
        .then(setList),
    [api]
  )
  useEffect(read, [read])

  /** Looks for the windows again, from the button. */
  function again() {
    setList(null)
    setProblem('')
    read()
  }

  /**
   * Photographs a window and closes. If it was closed meanwhile it says so, with the list read again.
   *
   * @param id - the window picked
   */
  async function take(id: string) {
    if (images.length >= MAX_PHOTOS) return setProblem(allegati.unaFoto)
    const picture = await api?.take(id).catch(() => null)
    if (!picture) {
      read()
      return setProblem(casella.windowPhoto.gone)
    }
    await addPhotos([new File([picture as BlobPart], 'finestra.jpg', { type: 'image/jpeg' })], WINDOW_PHOTO_SIDE)
    if (!draft.trim()) onDraft(casella.windowPhoto.ask)
    onDone()
    // The caret goes after the words, ready to complete them: the sheet gives the focus back first.
    window.setTimeout(() => document.getElementById(fieldId)?.focus(), 0)
  }

  return { list, problem, again, take, openSettings: () => void api?.openSettings() }
}
