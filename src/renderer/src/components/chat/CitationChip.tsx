import { BookOpen } from 'lucide-react'
import { useLanguage } from '../../language'

/**
 * A page of a PDF, or a chapter of a book, cited by an answer, as a small button that opens it there.
 *
 * @param props.page the page or the chapter, starting at 1
 * @param props.chapter true for a chapter
 * @param props.onOpen opens the document at a page
 * @returns the chip, to sit inside a line of text
 */
export function CitationChip({
  page,
  chapter,
  onOpen
}: {
  page: number
  chapter: boolean
  onOpen: (page: number, chapter: boolean) => void
}) {
  const labels = useLanguage().testi.chat.viewer
  return (
    <button
      type="button"
      onClick={() => onOpen(page, chapter)}
      aria-label={chapter ? labels.openAtChapter(page) : labels.openAtPage(page)}
      className="mx-0.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 align-baseline text-xs text-white hover:bg-white/20"
    >
      <BookOpen size={12} aria-hidden="true" />
      {chapter ? labels.chapterShort(page) : labels.pageShort(page)}
    </button>
  )
}
