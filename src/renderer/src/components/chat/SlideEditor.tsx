import { SLIDE_POINTS_MAX, SLIDE_TEXT_MAX } from '../../../../shared/limits'
import type { Slide } from '../../../../shared/slides'
import { useLanguage } from '../../language'

/**
 * The open slide, to correct: its title, and its points one per line.
 *
 * @param props.slide the slide
 * @param props.onChange takes it corrected
 * @param props.onRemove takes it out; missing for the only slide left
 * @returns the fields
 */
export function SlideEditor({
  slide,
  onChange,
  onRemove
}: {
  slide: Slide
  onChange: (slide: Slide) => void
  onRemove?: () => void
}) {
  const words = useLanguage().testi.slides

  /** The lines as points. A line too many is not taken: cutting the last point instead would lose it unseen. */
  const write = (text: string) => {
    const points = text.split('\n').map((point) => point.slice(0, SLIDE_TEXT_MAX))
    if (points.length <= SLIDE_POINTS_MAX) onChange({ ...slide, points })
  }

  return (
    <div className="mt-3 space-y-3">
      <label className="block">
        <span className="mb-1 block text-xs text-white/70">{words.heading}</span>
        <input
          className="field w-full"
          maxLength={SLIDE_TEXT_MAX}
          value={slide.title}
          onChange={(event) => onChange({ ...slide, title: event.target.value })}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs text-white/70">{words.points(SLIDE_POINTS_MAX)}</span>
        <textarea
          className="field w-full resize-y"
          rows={Math.min(SLIDE_POINTS_MAX, Math.max(3, slide.points.length + 1))}
          value={slide.points.join('\n')}
          onChange={(event) => write(event.target.value)}
        />
      </label>
      <button type="button" className="btn btn-outline" disabled={!onRemove} onClick={onRemove}>
        {words.remove}
      </button>
    </div>
  )
}
