import { useState } from 'react'
import { mapSource, type ReviewLine } from '../../../../shared/bookReview'
import { useLanguage } from '../../language'
import { MermaidBlock } from '../chat/MermaidBlock'
import { Sheet } from '../common/Sheet'
import { ProjectDocumentViewer } from '../viewer/ProjectDocumentViewer'
import { ReviewEnd } from './ReviewEnd'
import { ReviewHead } from './ReviewHead'
import { ReviewLines } from './ReviewLines'
import type { OpenBook } from './reviewStore'
import { useBookReview } from './useBookReview'

/**
 * The review of a book (proposal A of 23/12/2026): the chapter of today with its lines, its map and its cards.
 *
 * @param props.book the book
 * @returns the sheet
 */
export function ReviewSheet({ book }: { book: OpenBook }) {
  const words = useLanguage().testi.bookReview
  const state = useBookReview(book)
  const { ready, chapters, chapter, part, problem } = state
  const [opened, setOpened] = useState<ReviewLine | null>(null)
  const total = chapters.length
  const review = chapter?.review
  const written = Boolean(review?.lines.length)
  return (
    <>
      <Sheet title={words.title(book.name.replace(/\.[a-z\d]+$/i, ''))} subtitle={words.subtitle}>
        <div className="space-y-4 text-sm">
          {ready && !total && <p className="text-white/70">{words.none}</p>}
          <ReviewHead state={state} />
          {total > 0 && !chapter && <p>{words.over}</p>}
          {part && (
            <div className="flex items-center gap-2">
              <p role="status" className="min-w-0 flex-1 text-white/70">
                {words.part(part.at, part.total)}
              </p>
              <button type="button" className="btn btn-ghost" onClick={state.stop}>
                {words.stop}
              </button>
            </div>
          )}
          {problem && problem !== 'stopped' && (
            <p role="alert" className="text-red-300">
              {words.problems[problem]}
            </p>
          )}
          {chapter && !written && !part && (
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-solid" onClick={state.prepare}>
                {words.prepare}
              </button>
              {/* A chapter the model never manages to read must not stop the book. */}
              {!review?.skipped && (
                <button type="button" className="btn btn-ghost" onClick={() => void state.close('skip')}>
                  {words.skip}
                </button>
              )}
            </div>
          )}
          {review && written && (
            <>
              {review.partial && <p className="text-xs text-amber-100/80">{words.partial}</p>}
              <ReviewLines lines={review.lines} onOpen={setOpened} />
              {review.links.length > 0 && (
                <section>
                  <h4 className="font-semibold">{words.map}</h4>
                  <MermaidBlock code={mapSource(review.links)} />
                </section>
              )}
              <ReviewEnd state={state} />
            </>
          )}
        </div>
      </Sheet>
      {opened && (
        <ProjectDocumentViewer
          place={{
            projectId: book.projectId,
            name: book.name,
            // The parts of an ePub have no pages: the line is somewhere in its chapter.
            page: opened.page ?? (state.book ? (chapter?.from ?? null) : null),
            find: opened.quote
          }}
          onClose={() => setOpened(null)}
        />
      )}
    </>
  )
}
