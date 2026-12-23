import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'

/**
 * The arrows that turn the pages, and which one is on screen.
 *
 * @param props.page the page on screen
 * @param props.total how many there are
 * @param props.onTurn goes to another page
 * @returns the row
 */
export function PageTurner({ page, total, onTurn }: { page: number; total: number; onTurn: (page: number) => void }) {
  const labels = useLanguage().testi.chat.viewer
  return (
    <div className="flex items-center justify-center gap-3 py-2 text-sm">
      <Hint text={labels.previous}>
        <button
          type="button"
          className="btn-icon"
          aria-label={labels.previous}
          disabled={page <= 1}
          onClick={() => onTurn(page - 1)}
        >
          <ChevronLeft size={18} />
        </button>
      </Hint>
      <span>{labels.page(page, total)}</span>
      <Hint text={labels.next}>
        <button
          type="button"
          className="btn-icon"
          aria-label={labels.next}
          disabled={page >= total}
          onClick={() => onTurn(page + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </Hint>
    </div>
  )
}
