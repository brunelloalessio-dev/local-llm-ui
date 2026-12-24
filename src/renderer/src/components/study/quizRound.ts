import { useRef, useState } from 'react'
import type { StudyCard } from '../../../../shared/studyCards'
import type { Conversation, PersistedState, UiMessage } from '../../../../shared/types'
import { backTomorrow, type CardPlace } from '../../../../shared/voiceQuiz'

/** A round of cards as the voice needs it, whoever keeps it: the cards of today, or one deck. */
export type QuizRound = {
  /** What the cards are, over the question. */
  title: string
  /** The cards, which one is asked, those missed, and a number that changes with every round; null while it is read. */
  round: { cards: StudyCard[]; at: number; missed: unknown[]; nth: number } | null
  /** The messages of the chat of the card, which tell the language to read it in. */
  messages: UiMessage[]
  /** The computer did not answer, or the last answer was not saved. */
  failed: boolean
  /** How many of these cards come back tomorrow, null when it is not known. */
  tomorrow: number | null
  /** Remembers an answer and goes on. False when it was not saved: the round stays on that card. */
  answer: (knew: boolean) => Promise<boolean>
  /** Goes over the missed ones. */
  review: () => void
}

/**
 * Saves the answers of a round on the computer, one at a time.
 *
 * @returns `save`, which gives the new state, `null` when it was not saved and `'busy'` while another one is being
 * saved; whether the last one was `lost`; and `tomorrow`, how many of some cards come back tomorrow, if known
 */
export function useSavedAnswers() {
  const [lost, setLost] = useState(false)
  const [last, setLast] = useState<{ chats: Conversation[]; now: number } | null>(null)
  const busy = useRef(false)

  /** Saves the answer to one card. */
  async function save(card: CardPlace, knew: boolean): Promise<PersistedState | null | 'busy'> {
    if (busy.current) return 'busy'
    busy.current = true
    const { conversationId, messageId, index } = card
    // A card gone meanwhile (its chat was deleted elsewhere) is no failure: trying again would not find it either.
    const done = await window.lume.rispondiCarta(conversationId, messageId, index, knew).catch(() => null)
    busy.current = false
    setLost(!done)
    if (!done) return null
    setLast({ chats: done.state.conversations, now: Date.now() })
    return done.state
  }

  return { save, lost, tomorrow: (cards: CardPlace[]) => last && backTomorrow(cards, last.chats, last.now) }
}
