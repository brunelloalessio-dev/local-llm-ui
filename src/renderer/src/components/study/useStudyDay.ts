import { useEffect, useState } from 'react'
import type { TodayCard } from '../../../../shared/studyReview'
import { useSheetActions, useSheetData } from '../../app/sheetState'
import { useSavedAnswers } from './quizRound'

/** A card of today, with the days it stays away if known. */
type DayCard = TodayCard & { days: number }
/**
 * A round: its cards, where it is, and the ones missed. In a round again over the missed ones nothing is remembered.
 * `nth` counts the rounds.
 */
type Round = { cards: DayCard[]; at: number; missed: DayCard[]; again: boolean; nth: number }

/**
 * The round of the cards of today, asked to the computer when it opens.
 *
 * @returns the round (null while it is read), the messages of the chat of its card, whether the computer did not answer, `answer`, how many come back
 * tomorrow if known, `review` for the missed ones, and `reload` to ask the cards again
 */
export function useStudyDay() {
  const { mergeSnapshot } = useSheetActions()
  const { conversations } = useSheetData().state
  const { save, lost, tomorrow } = useSavedAnswers()
  const [round, setRound] = useState<Round | null>(null)
  const [unread, setUnread] = useState(false)
  const [asked, setAsked] = useState(0)
  useEffect(() => {
    let live = true
    window.lume.carteDiOggi().then(
      (cards) => live && setRound({ cards, at: 0, missed: [], again: false, nth: asked }),
      () => live && setUnread(true)
    )
    return () => {
      live = false
    }
  }, [asked])

  /**
   * Remembers an answer and goes on. ! Only once the computer has it: a phone without network stays on the card.
   *
   * @param knew - whether the person knew the card
   * @returns false when the answer was not saved
   */
  async function answer(knew: boolean): Promise<boolean> {
    const card = round?.cards[round.at]
    if (!round || !card) return true
    if (!round.again) {
      const state = await save(card, knew)
      if (state === 'busy') return true
      if (!state) return false
      mergeSnapshot(state)
    }
    setRound({ ...round, at: round.at + 1, missed: knew ? round.missed : [...round.missed, card] })
    return true
  }

  const chat = round?.cards[round.at]?.conversationId
  return {
    round,
    messages: conversations.find(({ id }) => id === chat)?.messages ?? [],
    failed: unread || lost,
    tomorrow: round && tomorrow(round.cards),
    answer,
    reload: () => setAsked(asked + 1),
    review: () => round && setRound({ cards: round.missed, at: 0, missed: [], again: true, nth: round.nth + 1 })
  }
}
