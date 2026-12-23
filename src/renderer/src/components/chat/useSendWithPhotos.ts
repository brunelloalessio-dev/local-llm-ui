import { useLatest } from '../../app/useLatest'
import { useChatCommands, useMessageBox } from './conversation'

/**
 * Sends some words with photos of their own, leaving what is being written where it was.
 *
 * @returns the function: the words, then the photos as data URLs
 */
export function useSendWithPhotos() {
  const { onWithPhotos } = useChatCommands()
  // The newest, read once the pictures are ready: whoever types meanwhile loses nothing.
  const box = useLatest(useMessageBox())
  return (text: string, photos: string[]) => {
    const { draft, onDraft, images, onImages, documents, onDocuments } = box.current
    onWithPhotos(text, photos)
    // ! Sending empties the box, whatever was sent: what was in it is not part of this message.
    onDraft(draft)
    onImages(images)
    onDocuments(documents)
  }
}
