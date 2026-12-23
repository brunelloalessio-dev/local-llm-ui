import { useEffect, useRef } from 'react'
import { textPages } from '../../../../shared/documentCitations'
import { useLanguage } from '../../language'

/**
 * The text Fioca read from a document, a block for each page or chapter, open at the one an answer cites.
 *
 * @param props.text the text, with its marks
 * @param props.page the page or chapter to show, if any
 * @returns the blocks
 */
export function PagedText({ text, page }: { text: string; page?: number | null }) {
  const labels = useLanguage().testi.chat.viewer
  const cited = useRef<HTMLElement | null>(null)
  const chapters = /^\[capitolo \d/m.test(text)
  // Once the text is drawn, the cited part comes to the top.
  // ! In braces: what `scrollIntoView` gives back is not a clean-up, and React would call it when the viewer closes.
  useEffect(() => {
    cited.current?.scrollIntoView({ block: 'start' })
  }, [text, page])
  return textPages(text).map((part, index) => {
    const here = Boolean(page) && part.page === page
    return (
      <section
        key={index}
        ref={here ? cited : undefined}
        data-page={chapters ? undefined : (part.page ?? undefined)}
        data-chapter={chapters ? (part.page ?? undefined) : undefined}
        className={`mx-auto mb-3 max-w-2xl rounded-lg px-3 py-2 ${here ? 'bg-white/5' : ''}`}
      >
        {part.page !== null && (
          <h3 className="mb-1 text-xs font-semibold">
            {chapters ? labels.chapterShort(part.page) : labels.pageShort(part.page)}
          </h3>
        )}
        <p data-part={index} className="selezionabile whitespace-pre-wrap text-sm leading-6">
          {part.text}
        </p>
      </section>
    )
  })
}
