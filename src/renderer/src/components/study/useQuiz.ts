import { useEffect, useMemo, useRef, useState } from 'react'
import { QUIZ_UNCLEAR_MAX } from '../../../../shared/limits'
import { TESTI, type Testi } from '../../../../shared/lingue/index'
import type { StudyCard } from '../../../../shared/studyCards'
import { cardsLanguage, missingAloud, quizWord, type QuizPhase } from '../../../../shared/voiceQuiz'
import type { TalkPhase } from '../../../../shared/voiceTalk'
import { useLanguage } from '../../language'
import { useScreenLocked } from '../common/screenLock'
import { useListen } from '../voice/useListen'
import { useMicLevel } from '../voice/useMicLevel'
import { useSpoken } from '../voice/useSpoken'
import { useTalkLevel } from '../voice/useTalkLevel'
import type { QuizRound } from './quizRound'

/**
 * Where one card is. `said` is null until there is something to check; `turn` tells two readings of a phase apart; `note`
 * is what to say before listening again, when it is not the check; `waiting` only for a button, after `misses` phrases in a
 * row that were not understood.
 */
type Turn = {
  card: string
  phase: QuizPhase
  said: string | null
  note: '' | 'unclear' | 'unsaved' | 'waiting'
  misses: number
  turn: number
}

/** A card at its start: its question is read. */
const fresh = (card: string): Turn => ({ card, phase: 'asking', said: null, note: '', misses: 0, turn: 0 })

/** What was right or missing in what was said; empty when nothing was. */
function checkOf(words: Testi['study'], card: StudyCard, said: string | null): string {
  if (!said?.trim()) return ''
  const missing = missingAloud(card, said)
  return missing.length ? words.missing(missing.join(', ')) : words.voice.right
}

/** What the voice says of a card at this moment. The answer is always read, also when it was right. */
function readingOf(words: Testi['study'], card: StudyCard, { phase, note, said }: Turn): string {
  if (phase === 'asking') return card.question
  if (note) return `${note === 'unsaved' ? words.unreachable : ''} ${words.voice.how}`
  return `${checkOf(words, card, said)} ${words.voice.answer(card.answer)} ${words.voice.how}`
}

/**
 * The round of «Interrogami a voce»: each card is read, answered, checked and judged, all by voice or with the buttons.
 * Nothing is sent anywhere: the ears are those of the dictation, the check is done here.
 *
 * @param source the round, kept by who opened the screen
 * @param onStop called when the person says to stop
 * @returns the round and what is on screen, `answer`, `show`, `skip`, `review`, and the level and phase for the drawing
 */
export function useQuiz(source: QuizRound, onStop: () => void) {
  const { lingua, testi } = useLanguage()
  const words = testi.study
  const language = useMemo(() => cardsLanguage(source.messages, lingua), [source.messages, lingua])
  // ! What is said, and the words to answer with, are in the language of the ears: that of the cards.
  const aloud = TESTI[language].study
  // Under the lock screen nobody is there: no voice and no ears until it is opened again.
  const locked = useScreenLocked()
  const { round, failed, tomorrow } = source
  const card = round?.cards[round.at]
  const key = `${round?.nth} ${round?.at}`
  const [state, setState] = useState<Turn>(() => fresh(''))
  const [heard, setHeard] = useState({ card: '', words: '' })
  const [problem, setProblem] = useState('')
  const [saving, setSaving] = useState(false)
  // Another card starts from its question, without waiting for a second drawing.
  const now: Turn = state.card === key ? state : fresh(key)
  /** Goes to another phase of this card. The ears try again, whatever stopped them before. */
  const go = (phase: QuizPhase, part: Partial<Turn> = {}) => {
    setHeard({ card: key, words: '' })
    setProblem('')
    setState((last) => {
      const from = last.card === key ? last : fresh(key)
      return { ...from, note: '', ...part, phase, turn: from.turn + 1 }
    })
  }
  /** Remembers how the card went. ! If it was not saved it says so and listens again, or the screen would stay deaf. */
  async function judge(knew: boolean) {
    if (saving) return
    setSaving(true)
    const kept = await source.answer(knew)
    setSaving(false)
    if (!kept) go('telling', { note: 'unsaved', misses: 0 })
  }

  const over = Boolean(round?.cards.length) && !card
  /** How many cards come back tomorrow, once the round is over and if it is known. */
  const backIn = (texts: Testi['study']) => (over && tomorrow !== null ? texts.voice.tomorrow(tomorrow) : '')
  /** How the round went, for the voice. */
  const ending = () =>
    round ? `${aloud.done(round.cards.length - round.missed.length, round.cards.length)} ${backIn(aloud)}` : ''
  const spoken = card ? readingOf(aloud, card, now) : ending()
  const quiet = saving || locked
  const speaking = !quiet && Boolean(round) && (!card || now.phase === 'asking' || now.phase === 'telling')
  /** The reading is over, or was cut: it listens. */
  const listen = () => {
    if (card) go(now.phase === 'asking' ? 'answering' : 'judging')
  }
  useSpoken(speaking ? `quiz ${key} ${now.turn}` : null, spoken, listen, language)

  const listening = Boolean(card) && !quiet && !speaking && !problem && now.note !== 'waiting'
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
    if (now.phase === 'answering') {
      const word = quizWord(said, ['stop', 'repeat', 'show'], card)
      if (word === 'stop') return onStop()
      if (word === 'repeat') return go('asking')
      return go('telling', { said: word ? '' : said })
    }
    const word = quizWord(said, ['stop', 'knew', 'again', 'repeat'])
    if (word === 'stop') return onStop()
    if (word === 'knew' || word === 'again') return void judge(word === 'knew')
    if (word === 'repeat') return go('telling', { misses: 0 })
    // Not understood: it says which words it is waiting for. ! Not for ever: a television on would keep it going.
    const misses = now.misses + 1
    if (misses >= QUIZ_UNCLEAR_MAX) return go('judging', { note: 'waiting', misses })
    go('telling', { note: 'unclear', misses })
  }
  useListen(
    listening,
    {
      onWords: (said) => {
        setHeard({ card: key, words: said })
        bump.current = 0.7
      },
      onSaid: hear,
      onProblem: setProblem
    },
    language
  )

  return {
    round,
    card,
    phase: now.phase,
    /** What was said about this card, or is being said. */
    heard: (heard.card === key && heard.words) || now.said || '',
    check: card ? checkOf(words, card, now.said) : '',
    /** What to do to say how it went: the words it understands, or the buttons. */
    how: now.note === 'waiting' ? words.voice.tap : aloud.voice.how,
    problem: problem || (failed ? words.unreachable : ''),
    /** How many cards come back tomorrow, once the round is over; empty when it is not known. */
    back: backIn(words),
    answer: (knew: boolean) => void judge(knew),
    /** Cuts the reading and listens; null when nothing is being read. */
    skip: speaking && card ? listen : null,
    show: () => go('telling', { said: '' }),
    review: source.review,
    level,
    phaseRef
  }
}
