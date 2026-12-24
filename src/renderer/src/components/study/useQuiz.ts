import { useEffect, useRef, useState } from 'react'
import { missingAloud, quizWord, type QuizPhase } from '../../../../shared/voiceQuiz'
import type { TalkPhase } from '../../../../shared/voiceTalk'
import { useLanguage } from '../../language'
import { useListen } from '../voice/useListen'
import { useMicLevel } from '../voice/useMicLevel'
import { useSpoken } from '../voice/useSpoken'
import { useTalkLevel } from '../voice/useTalkLevel'
import { useStudyDay } from './useStudyDay'

/** Where one card is. `said` is null until there is something to check; `turn` tells two readings of a phase apart. */
type Turn = { card: string; phase: QuizPhase; said: string | null; unclear: boolean; turn: number }

/**
 * The round of «Interrogami a voce»: each card is read, answered, checked and judged, all by voice or with the buttons.
 * Nothing is sent anywhere: the ears are those of the dictation, the check is done here.
 *
 * @param onStop called when the person says to stop
 * @returns the round and what is on screen, `answer`, `show`, `review`, and the level and phase for the drawing
 */
export function useQuiz(onStop: () => void) {
  const { study: words } = useLanguage().testi
  const { round, failed, answer, review } = useStudyDay()
  const card = round?.cards[round.at]
  const key = `${round?.again} ${round?.at}`
  const [state, setState] = useState<Turn>({ card: '', phase: 'asking', said: null, unclear: false, turn: 0 })
  const [heard, setHeard] = useState('')
  const [problem, setProblem] = useState('')
  // Another card starts from its question, without waiting for a second drawing.
  const now: Turn = state.card === key ? state : { card: key, phase: 'asking', said: null, unclear: false, turn: 0 }
  /** Goes to another phase of this card. */
  const go = (phase: QuizPhase, part: Partial<Turn> = {}) => {
    setHeard('')
    setState({ ...now, unclear: false, ...part, phase, turn: now.turn + 1 })
  }

  const missing = card && now.said !== null ? missingAloud(card, now.said) : null
  const check = missing && (missing.length ? (now.said ? words.missing(missing.join(', ')) : '') : words.voice.right)
  const spoken = !card
    ? round
      ? words.done(round.cards.length - round.missed.length, round.cards.length)
      : ''
    : now.phase === 'asking'
      ? card.question
      : now.unclear
        ? words.voice.how
        : [check, missing?.length ? words.voice.answer(card.answer) : '', words.voice.how].filter(Boolean).join(' ')
  const speaking = Boolean(round) && (!card || now.phase === 'asking' || now.phase === 'telling')
  useSpoken(speaking ? `quiz ${key} ${now.turn}` : null, spoken, () => {
    if (card) go(now.phase === 'asking' ? 'answering' : 'judging')
  })

  const listening = Boolean(card) && !speaking && !problem
  const level = useRef(0)
  const mic = useRef(0)
  const bump = useRef(0)
  const phaseRef = useRef<TalkPhase>('speaking')
  useEffect(() => {
    phaseRef.current = listening ? 'listening' : 'speaking'
  }, [listening])
  useMicLevel(listening, mic)
  useTalkLevel(phaseRef, mic, bump, level)

  /** What to do with a phrase, answering or judging. */
  function hear(said: string) {
    if (quizWord(said, ['stop'])) return onStop()
    if (now.phase === 'answering') {
      const word = quizWord(said, ['repeat', 'show'])
      if (word === 'repeat') return go('asking')
      return go('telling', { said: word ? '' : said })
    }
    const word = quizWord(said, ['knew', 'again', 'repeat'])
    if (word === 'knew' || word === 'again') return answer(word === 'knew')
    // Not understood: it says which words it is waiting for.
    go('telling', { unclear: word !== 'repeat' })
  }
  useListen(listening, {
    onWords: (said) => {
      setHeard(said)
      bump.current = 0.7
    },
    onSaid: hear,
    onProblem: setProblem
  })

  return {
    round,
    card,
    phase: now.phase,
    /** What was said about this card, or is being said. */
    heard: heard || now.said || '',
    check: check ?? '',
    problem: problem || (failed ? words.unreachable : ''),
    answer,
    show: () => go('telling', { said: '' }),
    review,
    level,
    phaseRef
  }
}
