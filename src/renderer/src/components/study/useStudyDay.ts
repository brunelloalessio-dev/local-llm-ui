import { useEffect, useState } from 'react'
import type { TodayCard } from '../../../../shared/studyReview'
import { useSheetActions } from '../../app/sheetState'

/** A card of today, with the days it stays away if known. */
type DayCard = TodayCard & { days: number }
/** A round: its cards, where it is, and the ones missed. In a round again over the missed ones nothing is remembered. */
type Round = { cards: DayCard[]; at: number; missed: DayCard[]; again: boolean }

/**
 * The round of the cards of today, asked to the computer when it opens.
 *
 * @returns the round (null while it is read), whether the computer did not answer, `answer`, and `review` for the
 * missed ones
 */
export function useStudyDay() {
  const { mergeSnapshot } = useSheetActions()
  const [round, setRound] = useState<Round | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    window.lume.carteDiOggi().then(
      (cards) => live && setRound({ cards, at: 0, missed: [], again: false }),
      () => live && setFailed(true)
    )
    return () => {
      live = false
    }
  }, [])

  /**
   * Remembers an answer and goes on. ! Only once the computer has it: a phone without network stays on the card.
   *
   * @param knew - whether the person knew the card
   */
  async function answer(knew: boolean) {
    const card = round?.cards[round.at]
    if (!round || !card) return
    if (!round.again) {
      const { conversationId, messageId, index } = card
      const done = await window.lume.rispondiCarta(conversationId, messageId, index, knew).catch(() => null)
      setFailed(!done)
      if (!done) return
      mergeSnapshot(done.state)
    }
    setRound({ ...round, at: round.at + 1, missed: knew ? round.missed : [...round.missed, card] })
  }

  return {
    round,
    failed,
    answer: (knew: boolean) => void answer(knew),
    review: () => round && setRound({ cards: round.missed, at: 0, missed: [], again: true })
  }
}
