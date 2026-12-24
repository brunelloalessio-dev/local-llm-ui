import { useEffect, useState } from 'react'
import type { UiMessage } from '../../../../shared/types'
import { dueCards } from '../../../../shared/studyReview'
import { useNow } from '../common/useNow'
import { useOpenChat } from './conversation'
import { useSavedAnswers } from '../study/quizRound'
import { closeStudy, useStudyOpen } from './studySession'

/**
 * The round of study cards under an answer, and the missed ones saved on the message.
 * The chat menu can open the whole deck or only the missed cards; saving them does not restart the round.
 *
 * @param message - the answer carrying the cards
 * @returns what the card shows, and how a tap moves it on
 */
export function useStudyDeck(message: UiMessage) {
  const { conversation } = useOpenChat()
  const session = useStudyOpen()
  const now = useNow(60_000)
  const { save, lost, tomorrow } = useSavedAnswers()
  const cards = message.studyCards ?? []
  const [deck, setDeck] = useState<number[]>(() => cards.map((_, index) => index))
  const [at, setAt] = useState(0)
  const [roundMissed, setRoundMissed] = useState<number[]>([])
  // The menu's request. Applied during render, so saving the missed cards does not restart the round.
  const asked = session?.messageId === message.id ? session.nonce : 0
  const [seen, setSeen] = useState(0)
  // Changes with every round, so the first card of a new one starts closed.
  const [round, setRound] = useState(0)
  if (asked !== seen) {
    setSeen(asked)
    if (asked && session && cards.length > 0) {
      const missed = message.studyMissed ?? []
      const due = dueCards(message, now)
      const picked = session.scope === 'missed' ? missed : session.scope === 'due' ? due : []
      setDeck(picked.length ? picked : cards.map((_, index) => index))
      setAt(0)
      setRound(asked)
      setRoundMissed([])
    }
  }
  useEffect(() => {
    if (!asked) return
    // ! scrollIntoView returns a promise here. The effect must not return it, or React treats it as cleanup.
    const node = document.getElementById(`msg-${message.id}`)
    if (node) void node.scrollIntoView({ block: 'nearest' })
    closeStudy(asked)
  }, [asked, message.id])

  /** The cards of the round, each with where it is. */
  const places = deck.map((index) => ({ conversationId: conversation?.id ?? '', messageId: message.id, index }))

  /**
   * Remembers the answer on the message and moves to the next card, once the computer has it.
   *
   * @param knew - whether the person knew the answer
   * @returns false when it was not saved: the card stays
   */
  async function answer(knew: boolean): Promise<boolean> {
    if (conversation) {
      const state = await save(places[at], knew)
      if (state === 'busy') return true
      if (!state) return false
    }
    // ! From the card that was answered, not from the last one: two quick taps are one answer.
    if (!knew) setRoundMissed([...roundMissed, deck[at]])
    setAt(at + 1)
    return true
  }

  /**
   * Starts a new round. What was missed stays saved.
   *
   * @param next - the cards of the round
   */
  function start(next: number[]) {
    setDeck(next)
    setAt(0)
    setRound((value) => value + 0.5)
    setRoundMissed([])
  }

  /** The same round, for who asks it by voice: a card answered there is answered here too. */
  const aloud = {
    round: { cards: deck.flatMap((index) => cards[index] ?? []), at, missed: roundMissed, nth: round },
    messages: conversation?.messages ?? [message],
    failed: lost,
    tomorrow: tomorrow(places),
    answer,
    review: () => start(roundMissed)
  }

  return { cards, deck, at, round, roundMissed, lost, answer, start, aloud }
}
