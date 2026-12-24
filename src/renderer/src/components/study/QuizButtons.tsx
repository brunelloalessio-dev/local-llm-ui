import { useLanguage } from '../../language'
import { useQuizState } from './quizState'

/**
 * The buttons of the voice round: the same things one can say, and «skip the reading» while the voice speaks, when nobody
 * listens.
 *
 * @param props.onClose stops the round
 * @returns the row at the bottom of the screen
 */
export function QuizButtons({ onClose }: { onClose: () => void }) {
  const { study: words, talk } = useLanguage().testi
  const { round, card, phase, answer, show, skip, review } = useQuizState()
  const checked = phase === 'telling' || phase === 'judging'
  const missed = round && !card ? round.missed.length : 0
  return (
    <div className="mb-10 mt-4">
      {/* ! Its place stays when it goes: the other buttons must not move under the finger. */}
      <div className="flex min-h-9 justify-center">
        {skip && (
          <button type="button" className="btn btn-ghost" onClick={skip}>
            {words.voice.skip}
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        {card && checked && (
          <>
            <button type="button" className="btn btn-solid btn-lg" onClick={() => answer(true)}>
              {words.knew}
            </button>
            <button type="button" className="btn btn-outline btn-lg" onClick={() => answer(false)}>
              {words.again}
            </button>
          </>
        )}
        {card && !checked && (
          <button type="button" className="btn btn-outline btn-lg" onClick={show}>
            {words.show}
          </button>
        )}
        {missed > 0 && (
          <button type="button" className="btn btn-solid btn-lg" onClick={review}>
            {words.review(missed)}
          </button>
        )}
        <button type="button" className="btn btn-outline btn-lg" onClick={onClose}>
          {card ? talk.stop : words.voice.close}
        </button>
      </div>
    </div>
  )
}
