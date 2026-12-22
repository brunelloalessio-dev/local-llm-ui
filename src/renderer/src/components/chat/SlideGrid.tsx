import type { Slide } from '../../../../shared/slides'
import { useLanguage } from '../../language'
import { SlideThumb } from './SlideThumb'

/**
 * The slides in two columns, each a button that opens it to correct.
 *
 * @param props.slides the presentation
 * @param props.picked the one open now
 * @param props.onPick takes the one touched
 * @returns the grid
 */
export function SlideGrid({
  slides,
  picked,
  onPick
}: {
  slides: Slide[]
  picked: number | null
  onPick: (index: number) => void
}) {
  const words = useLanguage().testi.slides
  return (
    <ul className="mt-3 grid grid-cols-2 gap-2">
      {slides.map((slide, index) => (
        <li key={index}>
          <button
            type="button"
            className={`block w-full rounded-md ${picked === index ? 'ring-2 ring-accent' : ''}`}
            aria-pressed={picked === index}
            onClick={() => onPick(index)}
          >
            <span className="sr-only">{words.slide(index + 1)}</span>
            <SlideThumb slide={slide} cover={index === 0} />
          </button>
        </li>
      ))}
    </ul>
  )
}
