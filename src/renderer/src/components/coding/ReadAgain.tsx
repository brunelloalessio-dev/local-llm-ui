import { useLanguage } from '../../language'
import type { useDoubts } from './doubts'

/**
 * «Read again» on top of the changes, and how the last reading went.
 *
 * @param props.state the doubts of the chat
 * @returns the button and its line
 */
export function ReadAgain({ state }: { state: ReturnType<typeof useDoubts> }) {
  const words = useLanguage().testi.coding.review
  const { doubts, review, reading, read } = state
  const said = !review
    ? words.note
    : (review.error ??
      (doubts.length
        ? `${words.found(doubts.length)}. ${words.note}`
        : review.dropped || review.doubts.length || review.unread
          ? words.note
          : words.none))
  return (
    <div className="mb-3 space-y-1">
      <button type="button" className="btn btn-outline" disabled={reading} onClick={() => void read()}>
        {reading ? words.reading : words.read}
      </button>
      <p role="status" className={`text-xs ${review?.error && !reading ? 'text-red-300' : 'text-white/70'}`}>
        {reading ? words.note : said}
        {!reading && review?.unread && ` ${words.unread(review.unread.join(', '))}`}
      </p>
    </div>
  )
}
