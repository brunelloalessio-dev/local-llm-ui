import { useState } from 'react'
import { GraduationCap } from 'lucide-react'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'

/**
 * The study cards the model drew from a document, under its answer: one question at a time, «Show the
 * answer», then «I knew it» or «Review again». At the end it says how many were known and can go over
 * the missed ones only. How it went stays on this screen: nothing is saved.
 *
 * @param props.message the answer carrying the cards
 * @returns the card, or nothing if the message has no study cards
 */
export function StudyCardsCard({ message }: { message: UiMessage }) {
  const t = useLanguage().testi.study
  const cards = message.studyCards ?? []
  // The cards of this round, by their place in the list: all of them, or the missed ones.
  const [deck, setDeck] = useState<number[]>(() => cards.map((_, index) => index))
  const [at, setAt] = useState(0)
  const [shown, setShown] = useState(false)
  const [missed, setMissed] = useState<number[]>([])
  if (cards.length === 0) return null
  const finished = at >= deck.length
  const card = cards[deck[at]]

  /**
   * Moves to the next card.
   *
   * @param knew whether the person knew the answer
   */
  function answer(knew: boolean) {
    if (!knew) setMissed((list) => [...list, deck[at]])
    setShown(false)
    setAt((value) => value + 1)
  }

  /**
   * Starts a new round.
   *
   * @param next the cards of the round
   */
  function start(next: number[]) {
    setDeck(next)
    setAt(0)
    setMissed([])
    setShown(false)
  }

  return (
    <div className="answer-card" aria-live="polite">
      <p className="card-head">
        <GraduationCap size={14} aria-hidden="true" />
        {t.title}
        {!finished && <span className="ml-auto tabular-nums">{t.position(at + 1, deck.length)}</span>}
      </p>
      {!finished && (
        // How far the round has gone: a thin bar, without numbers, beside the count in the head.
        <div className="mt-2 h-1 rounded-full bg-white/10" aria-hidden="true">
          <div className="h-1 rounded-full bg-white/70" style={{ width: `${((at + 1) / deck.length) * 100}%` }} />
        </div>
      )}
      {finished || !card ? (
        <>
          <p className="mt-3 text-ui">{t.done(deck.length - missed.length, deck.length)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {missed.length > 0 && (
              <button type="button" onClick={() => start(missed)} className="btn btn-solid">
                {t.review(missed.length)}
              </button>
            )}
            <button
              type="button"
              onClick={() => start(cards.map((_, index) => index))}
              className={`btn ${missed.length > 0 ? 'btn-ghost' : 'btn-outline'}`}
            >
              {t.restart}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 break-words text-ui font-medium">{card.question}</p>
          {shown && <p className="mt-2 whitespace-pre-wrap break-words text-sm">{card.answer}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {shown ? (
              <>
                <button type="button" onClick={() => answer(true)} className="btn btn-solid">
                  {t.knew}
                </button>
                <button type="button" onClick={() => answer(false)} className="btn btn-ghost">
                  {t.again}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setShown(true)} className="btn btn-outline">
                {t.show}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
