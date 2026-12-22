import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { useLanguage } from '../../language'
import { sameWindow } from '../../windowPhotos'
import { useMessageBox } from '../chat/conversation'
import { Hint } from '../common/Hint'
import { MarkScreen } from './MarkScreen'

/**
 * The pencil next to an attached photo: opens it on the whole window to draw on it. The marked photo takes the place
 * of the other, and an empty message gets a word on where to look.
 *
 * @param props.index its place among the attached photos
 * @returns the button, and the window while it is open
 */
export function PhotoMarkButton({ index }: { index: number }) {
  const words = useLanguage().testi.casella.photoMark
  const { images, onImages, draft, onDraft } = useMessageBox()
  const [open, setOpen] = useState(false)

  /** Puts the marked photo in the message. @param pointed - whether something was pointed at, not only covered */
  function close(marked?: string, pointed?: boolean) {
    setOpen(false)
    if (!marked) return
    sameWindow(images[index], marked)
    onImages(images.map((image, place) => (place === index ? marked : image)))
    if (pointed && !draft.trim()) onDraft(words.ask)
  }

  return (
    <>
      <Hint text={words.open}>
        <button type="button" className="btn-icon" aria-label={words.open} onClick={() => setOpen(true)}>
          <Pencil size={16} />
        </button>
      </Hint>
      {open && <MarkScreen src={images[index]} onClose={close} />}
    </>
  )
}
