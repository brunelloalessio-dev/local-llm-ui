import { GraduationCap } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { AloudButton } from '../study/AloudButton'
import { QuizScreen } from '../study/QuizScreen'
import { StudyProgress } from '../study/StudyProgress'
import { StudyQuestion } from '../study/StudyQuestion'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useStudyDeck } from './useStudyDeck'

/**
 * The study cards the model drew from a document, under its answer: one question at a time, «Show the
 * answer», then «I knew it» or «Review again». An answer can be written first: «Correct» then shows the
 * card's answer with what was missing («Quiz me», checked here without the model). At the end it says how many were known and can go over
 * the missed ones only. Which were missed is saved on the message, so the chat menu can open them
 * again another day. «Quiz me aloud» asks the same round by voice, from the card where it is.
 *
 * @param props.message the answer carrying the cards
 * @returns the card, or nothing if the message has no study cards
 */
export function StudyCardsCard({ message }: { message: UiMessage }) {
  const t = useLanguage().testi.study
  const { cards, deck, at, round, roundMissed, lost, answer, start, aloud } = useStudyDeck(message)
  const [asking, setAsking] = useState(false)
  if (cards.length === 0) return null

  const finished = at >= deck.length
  const card = cards[deck[at]]

  return (
    <div className="answer-card" aria-live="polite">
      <p className="card-head">
        <GraduationCap size={14} aria-hidden="true" />
        {t.title}
        {!finished && <span className="ml-auto tabular-nums">{t.position(at + 1, deck.length)}</span>}
      </p>
      {!finished && <StudyProgress at={at + 1} total={deck.length} />}
      {finished || !card ? (
        <>
          <p className="mt-3 text-ui">{t.done(deck.length - roundMissed.length, deck.length)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {roundMissed.length > 0 && (
              <button type="button" onClick={() => start(roundMissed)} className="btn btn-solid">
                {t.review(roundMissed.length)}
              </button>
            )}
            <button
              type="button"
              onClick={() => start(cards.map((_, index) => index))}
              className={`btn ${roundMissed.length > 0 ? 'btn-ghost' : 'btn-outline'}`}
            >
              {t.restart}
            </button>
          </div>
        </>
      ) : (
        <>
          <StudyQuestion key={`${round} ${at}`} card={card} onAnswer={(knew) => void answer(knew)} />
          {lost && <p className="mt-2 text-sm text-red-300">{t.unreachable}</p>}
          <AloudButton onClick={() => setAsking(true)} />
        </>
      )}
      {/* Out of the chat, which moves and scrolls by itself. */}
      {asking &&
        createPortal(
          <QuizScreen source={{ ...aloud, title: t.title }} onClose={() => setAsking(false)} />,
          document.body
        )}
    </div>
  )
}
