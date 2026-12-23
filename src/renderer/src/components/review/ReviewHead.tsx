import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import type { useBookReview } from './useBookReview'

/**
 * Which chapter is on screen, its title, and the arrows to the others.
 *
 * @param props.state the book being reviewed
 * @returns the row, or nothing before the chapters are known
 */
export function ReviewHead({ state }: { state: ReturnType<typeof useBookReview> }) {
  const words = useLanguage().testi.bookReview
  const { chapters, chapter, at, isToday, part, goTo } = state
  const total = chapters.length
  if (!total) return null
  const arrows = [
    { label: words.previous, Icon: ChevronLeft, to: at - 1, off: at === 0 },
    { label: words.next, Icon: ChevronRight, to: at + 1, off: at >= total - 1 }
  ]
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-white/70">
          {chapter ? (isToday ? words.today : words.other)(at + 1, total) : words.position(total, total)}
        </p>
        {chapter && <h3 className="text-ui font-semibold">{chapter.title}</h3>}
      </div>
      {arrows.map(({ label, Icon, to, off }) => (
        <Hint key={label} text={label}>
          <button
            type="button"
            className="btn-icon"
            aria-label={label}
            disabled={off || part !== null}
            onClick={() => goTo(to)}
          >
            <Icon size={18} aria-hidden="true" />
          </button>
        </Hint>
      ))}
    </div>
  )
}
