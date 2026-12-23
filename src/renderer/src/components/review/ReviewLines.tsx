import type { ReviewLine } from '../../../../shared/bookReview'
import { useLanguage } from '../../language'

/**
 * The ten lines of a chapter: each opens the book where it says so.
 *
 * @param props.lines the lines
 * @param props.onOpen opens the book at a line
 * @returns the list
 */
export function ReviewLines({ lines, onOpen }: { lines: ReviewLine[]; onOpen: (line: ReviewLine) => void }) {
  const words = useLanguage().testi.bookReview
  return (
    <section>
      <h4 className="font-semibold">{words.lines}</h4>
      <p className="text-xs text-white/70">{words.linesNote}</p>
      <ol className="mt-2 space-y-1">
        {lines.map((line, index) => (
          <li key={index}>
            <button
              type="button"
              aria-label={words.openLine(line.text)}
              onClick={() => onOpen(line)}
              className="flex w-full gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-white/10"
            >
              <span className="w-5 shrink-0 text-right tabular-nums text-white/70">{index + 1}</span>
              <span className="min-w-0 flex-1">{line.text}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
