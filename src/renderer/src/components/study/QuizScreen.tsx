import { useLanguage } from '../../language'
import { Modal } from '../common/Modal'
import { TalkCanvas } from '../voice/TalkCanvas'
import { QuizButtons } from './QuizButtons'
import { QuizContext } from './quizState'
import { useQuiz } from './useQuiz'

/**
 * «Interrogami a voce», full screen: the candle of «Parla con Fioca», the question, what was heard and what was missing.
 * Everything can be said or tapped. Esc stops.
 *
 * @param props.onClose called when it is over or stopped
 * @returns the screen
 */
export function QuizScreen({ onClose }: { onClose: () => void }) {
  const { study: words, talk } = useLanguage().testi
  const quiz = useQuiz(onClose)
  const { round, card, phase, heard, check, problem, level, phaseRef } = quiz
  const status = { asking: '', answering: talk.listening, telling: '', judging: words.voice.how }[phase]
  const total = round?.cards.length ?? 0
  return (
    <Modal label={words.voice.title} onClose={onClose}>
      <div className="fixed inset-0 z-50 flex flex-col items-center bg-surface px-6 text-center text-white">
        <p className="mt-10 text-xs text-white/70">
          {words.today}
          {round && card && ` · ${words.position(round.at + 1, total)}`}
        </p>
        <div className="relative min-h-0 w-full flex-1">
          <TalkCanvas level={level} phase={phaseRef} scale={0.9} />
        </div>
        <div className="flex w-full max-w-xl flex-col items-center gap-2 overflow-y-auto" aria-live="polite">
          <p className="break-words text-2xl font-semibold">
            {card
              ? card.question
              : !round
                ? words.loading
                : total
                  ? words.done(total - round.missed.length, total)
                  : words.none}
          </p>
          {card && heard && <p className="break-words text-ui text-white/70">«{heard}»</p>}
          {card && check && <p className="break-words text-ui">{check}</p>}
          {card && (phase === 'telling' || phase === 'judging') && (
            <p className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words text-sm">{card.answer}</p>
          )}
          <p role="status" className={`min-h-6 text-sm ${problem ? 'text-red-300' : 'text-white/70'}`}>
            {problem || (card ? status : '')}
          </p>
        </div>
        <QuizContext.Provider value={quiz}>
          <QuizButtons onClose={onClose} />
        </QuizContext.Provider>
      </div>
    </Modal>
  )
}
