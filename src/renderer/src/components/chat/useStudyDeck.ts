import { useEffect, useState } from 'react'
import type { UiMessage } from '../../../../shared/types'
import { dueCards } from '../../../../shared/studyReview'
import { useNow } from '../common/useNow'
import { useOpenChat } from './conversation'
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
  const cards = message.studyCards ?? []
  const [deck, setDeck] = useState<number[]>(() => cards.map((_, index) => index))
  const [at, setAt] = useState(0)
  const [shown, setShown] = useState(false)
  const [roundMissed, setRoundMissed] = useState<number[]>([])
  const [kept, setKept] = useState<number[]>(() => message.studyMissed ?? [])
  // The menu's request. Applied during render, so saving the missed cards does not restart the round.
  const asked = session?.messageId === message.id ? session.nonce : 0
  const [seen, setSeen] = useState(0)
  if (asked !== seen) {
    setSeen(asked)
    if (asked && session && cards.length > 0) {
      const missed = message.studyMissed ?? []
      const due = dueCards(message.studyDue, now)
      const picked = session.scope === 'missed' ? missed : session.scope === 'due' ? due : []
      setDeck(picked.length ? picked : cards.map((_, index) => index))
      setAt(0)
      setRoundMissed([])
      setShown(false)
    }
  }
  useEffect(() => {
    if (!asked) return
    // ! scrollIntoView returns a promise here. The effect must not return it, or React treats it as cleanup.
    const node = document.getElementById(`msg-${message.id}`)
    if (node) void node.scrollIntoView({ block: 'nearest' })
    closeStudy(asked)
  }, [asked, message.id])

  /**
   * Remembers the cards still to review, on the message.
   *
   * @param next - their indexes
   * @param wrong - the card just answered wrong, if that is what happened
   */
  function remember(next: number[], wrong?: number) {
    setKept(next)
    const chatId = conversation?.id
    if (!chatId) return
    void window.lume.segnaStudio(chatId, message.id, next.join(','), wrong === undefined ? '' : String(wrong))
  }

  /**
   * Moves to the next card.
   *
   * @param knew - whether the person knew the answer
   */
  function answer(knew: boolean) {
    const index = deck[at]
    if (!knew) setRoundMissed((list) => [...list, index])
    remember(knew ? kept.filter((item) => item !== index) : [...new Set([...kept, index])], knew ? undefined : index)
    setShown(false)
    setAt((value) => value + 1)
  }

  /**
   * Starts a new round. What was missed stays saved.
   *
   * @param next - the cards of the round
   */
  function start(next: number[]) {
    setDeck(next)
    setAt(0)
    setRoundMissed([])
    setShown(false)
  }

  return { cards, deck, at, shown, setShown, roundMissed, answer, start }
}
