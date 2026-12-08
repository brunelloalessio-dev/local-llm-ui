import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'
import { RemoveButton } from './RemoveButton'

/**
 * The small preview of the attached photo, with the cross that removes it. No props.
 *
 * @returns the preview, or nothing without a photo
 */
export function AttachedPhoto() {
  const { casella: labels } = useLanguage().testi
  const { image, onImage } = useMessageBox()
  if (!image) return null
  return (
    <div className="flex items-center gap-2 px-3 pt-2">
      <img src={image} alt={labels.fotoAllegata} className="h-14 w-14 rounded-xl object-cover" />
      <RemoveButton label={labels.togliFoto} onClick={() => onImage(null)} />
    </div>
  )
}
