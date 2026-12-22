import { useContext } from 'react'
import { useLanguage } from '../../language'
import { BillOpenContext } from './billOpen'

/**
 * A figure of a bill, which opens the document at the page it was read from. Plain text where it cannot be opened.
 *
 * @param props.text the figure
 * @param props.page the page it is on, or null in a document without pages
 * @returns the figure
 */
export function BillFigure({ text, page }: { text: string; page: number | null }) {
  const words = useLanguage().testi.bills
  const at = useContext(BillOpenContext)
  const place = at?.place(page)
  if (!at || !place) return <span className="tabular-nums">{text}</span>
  return (
    <button
      type="button"
      onClick={() => at.open(place)}
      aria-label={words.openAt(text, at.document)}
      className="tabular-nums underline decoration-white/30 underline-offset-4 hover:decoration-white"
    >
      {text}
    </button>
  )
}
