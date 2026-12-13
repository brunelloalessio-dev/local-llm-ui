import { Play } from 'lucide-react'
import { useLanguage } from '../../language'
import { useChatChoices, useOpenChat } from '../chat/conversation'
import { useAnswer } from '../chat/answerView'

/**
 * Under the last answer of a coding chat in Plan mode: the button that turns Plan off and sends «Go»,
 * so the model carries the plan out with its tools. Reads the answer from its context.
 *
 * @returns the button, or nothing
 */
export function CodingGo() {
  const { streaming, message, canRetry, latest, commands } = useAnswer()
  const { conversation } = useOpenChat()
  const { onCodingPlan } = useChatChoices()
  const words = useLanguage().testi.coding.header
  if (streaming || !canRetry || !latest || !conversation?.codingPlan || !message.content.trim()) return null
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/60">
      <span>{words.goNote}</span>
      <button
        type="button"
        onClick={() => void onCodingPlan(false).then(() => commands.onFollowUp(words.go))}
        className="tono flex items-center gap-1.5 rounded-full px-3 py-1.5"
      >
        <Play size={12} aria-hidden="true" />
        {words.go}
      </button>
    </div>
  )
}
