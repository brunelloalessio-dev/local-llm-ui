import { markPath } from '../../../../shared/photoMarks'
import { useLanguage } from '../../language'
import { MARK_EDGE, MARK_INK, type PhotoSize, type usePhotoMarks } from './usePhotoMarks'

/**
 * The marks over the photo, as they will be in it, and the area that draws them.
 *
 * @param props.size the photo's own size
 * @param props.state the marks and the handlers
 * @returns the layer, as big as the photo under it
 */
export function MarkLayer({ size, state }: { size: PhotoSize; state: ReturnType<typeof usePhotoMarks> }) {
  const words = useLanguage().testi.casella.photoMark
  return (
    <svg
      role="img"
      aria-label={words.area}
      viewBox={`0 0 ${size.width} ${size.height}`}
      className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
      {...state.handlers}
    >
      {state.marks.map((mark, index) => {
        const path = markPath(mark, state.width)
        if (mark.tool === 'cover') return <path key={index} d={path} fill="black" />
        return (
          <g key={index} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={path} stroke={MARK_EDGE} strokeWidth={state.width * 2} />
            <path d={path} stroke={MARK_INK} strokeWidth={state.width} />
          </g>
        )
      })}
    </svg>
  )
}
