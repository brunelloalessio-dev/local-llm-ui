import { BookOpen } from 'lucide-react'
import { useLanguage } from '../../language'

/**
 * A page cited by an answer, as a small button that opens the PDF at that page.
 *
 * @param props.page the page, starting at 1
 * @param props.onOpen opens the document at a page
 * @returns the chip, to sit inside a line of text
 */
export function CitationChip({ page, onOpen }: { page: number; onOpen: (page: number) => void }) {
  const labels = useLanguage().testi.chat.viewer
  return (
    <button
      type="button"
      onClick={() => onOpen(page)}
      aria-label={labels.openAtPage(page)}
      className="mx-0.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 align-baseline text-xs text-white hover:bg-white/20"
    >
      <BookOpen size={12} aria-hidden="true" />
      {labels.pageShort(page)}
    </button>
  )
}
