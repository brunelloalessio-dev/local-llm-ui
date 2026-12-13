import { useLanguage } from '../../language'
import { ViewerFrame } from './ViewerFrame'
import { ZoomStage } from './ZoomStage'

/**
 * One photo of a message, as big as the window.
 *
 * @param props.src the photo, as a data URL
 * @param props.onClose closes the viewer
 * @returns the viewer
 */
export function PhotoViewer({ src, onClose }: { src: string; onClose: () => void }) {
  const labels = useLanguage().testi.chat.viewer
  return (
    <ViewerFrame title={labels.photo} onClose={onClose}>
      <ZoomStage>
        <img src={src} alt="" draggable={false} className="max-h-full max-w-full object-contain" />
      </ZoomStage>
    </ViewerFrame>
  )
}
