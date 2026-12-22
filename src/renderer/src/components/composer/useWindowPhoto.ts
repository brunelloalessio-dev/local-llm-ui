import { useCallback, useEffect, useState } from 'react'
import { MAX_PHOTOS } from '../../../../shared/limits'
import type { WindowList } from '../../../../shared/windowPhoto'
import { photographWindow } from '../../windowPhotos'
import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'

/** How long the sheet takes to let the focus go. */
const FOCUS_MS = 60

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
  const { draft, onDraft, images, onImages, fieldId = 'messaggio' } = useMessageBox()
  const [list, setList] = useState<WindowList | null>(null)
  const [problem, setProblem] = useState('')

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
    const name = list?.status === 'ok' ? (list.windows.find((window) => window.id === id)?.name ?? '') : ''
    const photo = await photographWindow({ id, name }, allegati).catch(() => null)
    if (!photo) {
      read()
      return setProblem(casella.windowPhoto.gone)
    }
    onImages([...images, photo])
    if (!draft.trim()) onDraft(casella.windowPhoto.ask)
    onDone()
    // The caret goes after the words, ready to complete them. ! A moment later: until the sheet is gone it keeps the
    // focus for itself, and then gives it back to the plus button.
    window.setTimeout(() => document.getElementById(fieldId)?.focus(), FOCUS_MS)
  }

  return { list, problem, again, take, openSettings: () => void api?.openSettings() }
}
