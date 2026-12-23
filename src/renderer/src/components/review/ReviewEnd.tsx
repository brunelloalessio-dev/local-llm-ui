import { useLanguage } from '../../language'
import { showStudy } from '../study/studyStore'
import { showReview } from './reviewStore'
import type { useBookReview } from './useBookReview'

/**
 * What ends a chapter: its cards from today or «Skip», and once done where the cards are and when the next one is.
 *
 * @param props.state the book being reviewed
 * @returns the buttons and their note
 */
export function ReviewEnd({ state }: { state: ReturnType<typeof useBookReview> }) {
  const words = useLanguage().testi.bookReview
  const { chapter, at, close, goTo } = state
  const review = chapter?.review
  if (!review) return null
  if (review.done)
    return (
      <div className="space-y-2">
        <p>{words.done}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-solid"
            onClick={() => {
              showReview(null)
              showStudy(true)
            }}
          >
            {words.study}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => goTo(at + 1)}>
            {words.goOn}
          </button>
        </div>
        <p className="text-xs text-white/70">{words.tomorrow}</p>
      </div>
    )
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {review.cards.length > 0 && (
          <button type="button" className="btn btn-solid" onClick={() => void close('cards')}>
            {words.cards(review.cards.length)}
          </button>
        )}
        {!review.skipped && (
          <button type="button" className="btn btn-ghost" onClick={() => void close('skip')}>
            {words.skip}
          </button>
        )}
      </div>
      <p className="text-xs text-white/70">{review.cards.length ? words.cardsNote : words.noCards}</p>
    </div>
  )
}
