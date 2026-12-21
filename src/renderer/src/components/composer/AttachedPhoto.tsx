import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'
import { PhotoMarkButton } from '../photoMark/PhotoMarkButton'
import { PhotoTextButton } from './PhotoTextButton'
import { RemoveButton } from './RemoveButton'
import { MAX_PHOTOS } from '../../../../shared/limits'

/**
 * The small previews of the attached photos, each with the cross that removes it, and a
 * counter once there is more than one. No props.
 *
 * @returns the row of previews, or nothing without photos
 */
export function AttachedPhoto() {
  const { casella: labels } = useLanguage().testi
  const { images, onImages } = useMessageBox()
  if (!images.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2 px-3 pt-2">
      {images.map((src, index) => (
        <div key={`${index}-${src.length}`} className="flex items-center gap-1">
          <img src={src} alt={labels.fotoAllegata} className="h-14 w-14 rounded-xl object-cover" />
          <PhotoMarkButton index={index} />
          <PhotoTextButton photo={src} />
          <RemoveButton label={labels.togliFoto} onClick={() => onImages(images.filter((_, i) => i !== index))} />
        </div>
      ))}
      {images.length > 1 && (
        <span className="text-xs text-white/70">{labels.contaFoto(images.length, MAX_PHOTOS)}</span>
      )}
    </div>
  )
}
