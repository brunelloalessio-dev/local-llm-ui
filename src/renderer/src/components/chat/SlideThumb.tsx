import type { Slide } from '../../../../shared/slides'

/**
 * A slide in small, as the file will show it: white, dark text, the cover centred.
 *
 * @param props.slide its title and points
 * @param props.cover true for the first one
 * @returns the drawing, 16:9; what does not fit is cut
 */
export function SlideThumb({ slide, cover }: { slide: Slide; cover: boolean }) {
  return (
    <span
      className={`flex aspect-video flex-col overflow-hidden rounded-md bg-white p-2 text-micro leading-tight text-surface ${cover ? 'items-center justify-center text-center' : 'items-start text-left'}`}
    >
      <span className="line-clamp-2 shrink-0 break-words font-semibold">{slide.title}</span>
      <span className={`mt-1 block min-h-0 break-words ${cover ? '' : 'w-full'}`}>
        {slide.points.map((point, index) => (
          <span key={index} className="line-clamp-1">
            {cover ? point : `• ${point}`}
          </span>
        ))}
      </span>
    </span>
  )
}
