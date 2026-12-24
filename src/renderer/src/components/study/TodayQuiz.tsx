import { useLanguage } from '../../language'
import { QuizScreen } from './QuizScreen'
import { useStudyDay } from './useStudyDay'

/**
 * The cards of today, asked aloud.
 *
 * @param props.onClose called when it is over or stopped
 * @returns the screen of the voice round
 */
export function TodayQuiz({ onClose }: { onClose: () => void }) {
  const { today } = useLanguage().testi.study
  const day = useStudyDay()
  return <QuizScreen source={{ ...day, title: today }} onClose={onClose} />
}
